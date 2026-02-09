import { getUserFromEvent } from '~~/server/utils/auth'
import { db, schema } from '~~/server/database'
import { eq } from 'drizzle-orm'
import { syncAccountCalendars, syncCalendarEvents } from '~~/server/utils/calendar-sync'

export default defineEventHandler(async (event) => {
  const user = await getUserFromEvent(event)

  const accounts = db.select().from(schema.accounts)
    .where(eq(schema.accounts.userId, user.id))
    .all()

  // Default range: 3 months before and after
  const now = new Date()
  const start = new Date(now)
  start.setMonth(start.getMonth() - 3)
  const end = new Date(now)
  end.setMonth(end.getMonth() + 3)

  const startDate = start.toISOString().split('T')[0]
  const endDate = end.toISOString().split('T')[0]

  const errors: string[] = []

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
      errors.push(`${account.label}: ${err.message}`)
    }
  }

  return {
    ok: errors.length === 0,
    synced: accounts.length - errors.length,
    errors,
  }
})
