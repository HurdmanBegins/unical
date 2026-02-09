import { db, schema } from '../database'
import { eq } from 'drizzle-orm'
import { syncAccountCalendars, syncCalendarEvents } from '../utils/calendar-sync'
import webpush from 'web-push'

// This function is meant to be called periodically (e.g., via setInterval in a Nitro plugin)
export async function runPeriodicSync() {
  const accounts = db.select().from(schema.accounts).all()

  const now = new Date()
  const start = new Date(now)
  start.setMonth(start.getMonth() - 1)
  const end = new Date(now)
  end.setMonth(end.getMonth() + 3)

  const startDate = start.toISOString().split('T')[0]
  const endDate = end.toISOString().split('T')[0]

  for (const account of accounts) {
    try {
      await syncAccountCalendars(account.id)
      const calendars = db.select().from(schema.calendars)
        .where(eq(schema.calendars.accountId, account.id))
        .all()

      for (const cal of calendars) {
        await syncCalendarEvents(cal.id, startDate, endDate)
      }
    } catch (err: any) {
      console.error(`Periodic sync failed for account ${account.id}:`, err.message)
    }
  }
}

// Check for upcoming events and send push notifications
export async function checkAndSendNotifications() {
  const config = useRuntimeConfig()

  if (!config.vapidPublicKey || !config.vapidPrivateKey) return

  webpush.setVapidDetails(
    config.vapidEmail || 'mailto:admin@example.com',
    config.vapidPublicKey,
    config.vapidPrivateKey
  )

  const now = new Date()
  const users = db.select().from(schema.users).all()

  for (const user of users) {
    const settings = db.select().from(schema.notificationSettings)
      .where(eq(schema.notificationSettings.userId, user.id))
      .all()
      .filter((s) => s.enabled)

    if (settings.length === 0) continue

    const subscriptions = db.select().from(schema.pushSubscriptions)
      .where(eq(schema.pushSubscriptions.userId, user.id))
      .all()

    if (subscriptions.length === 0) continue

    // Get user's visible calendars
    const accounts = db.select().from(schema.accounts)
      .where(eq(schema.accounts.userId, user.id))
      .all()

    const calIds: number[] = []
    for (const acc of accounts) {
      const cals = db.select().from(schema.calendars)
        .where(eq(schema.calendars.accountId, acc.id))
        .all()
        .filter((c) => c.visible)
      calIds.push(...cals.map((c) => c.id))
    }

    // Check each reminder setting
    for (const setting of settings) {
      const targetCalIds = setting.calendarId ? [setting.calendarId] : calIds
      const reminderTime = new Date(now.getTime() + setting.remindMinutes * 60000)
      const windowStart = new Date(reminderTime.getTime() - 30000) // 30s window
      const windowEnd = new Date(reminderTime.getTime() + 30000)

      const events = db.select().from(schema.eventsCache).all()
        .filter((e) => {
          if (!targetCalIds.includes(e.calendarId)) return false
          const eventStart = new Date(e.startAt)
          return eventStart >= windowStart && eventStart <= windowEnd
        })

      for (const event of events) {
        const payload = JSON.stringify({
          title: `UniCal - ${event.title}`,
          body: `Dans ${setting.remindMinutes} minutes${event.location ? ` - ${event.location}` : ''}`,
          tag: `event-${event.id}`,
          url: '/calendar',
        })

        for (const sub of subscriptions) {
          try {
            const keys = JSON.parse(sub.keysJson)
            await webpush.sendNotification(
              { endpoint: sub.endpoint, keys },
              payload
            )
          } catch (err: any) {
            if (err.statusCode === 410) {
              // Subscription expired, remove it
              db.delete(schema.pushSubscriptions)
                .where(eq(schema.pushSubscriptions.id, sub.id))
                .run()
            }
          }
        }
      }
    }
  }
}
