import { getUserFromEvent } from '~~/server/utils/auth'
import { db, schema } from '~~/server/database'
import { eq, and, isNull } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const user = await getUserFromEvent(event)

  const settings = db.select().from(schema.notificationSettings)
    .where(eq(schema.notificationSettings.userId, user.id))
    .all()

  const subscriptions = db.select().from(schema.pushSubscriptions)
    .where(eq(schema.pushSubscriptions.userId, user.id))
    .all()

  return {
    settings: settings.map((s) => ({
      id: s.id,
      calendarId: s.calendarId,
      remindMinutes: s.remindMinutes,
      enabled: s.enabled,
    })),
    pushEnabled: subscriptions.length > 0,
  }
})
