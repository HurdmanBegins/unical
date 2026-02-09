import { getUserFromEvent } from '~~/server/utils/auth'
import { db, schema } from '~~/server/database'
import { eq, and, isNull } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const user = await getUserFromEvent(event)
  const body = await readBody(event)

  const { calendarId, remindMinutes, enabled } = body

  if (remindMinutes !== undefined && (typeof remindMinutes !== 'number' || remindMinutes < 0)) {
    throw createError({ statusCode: 400, message: 'remindMinutes invalide' })
  }

  // Find or create setting
  let setting
  if (calendarId) {
    setting = db.select().from(schema.notificationSettings)
      .where(and(
        eq(schema.notificationSettings.userId, user.id),
        eq(schema.notificationSettings.calendarId, calendarId)
      ))
      .get()
  } else {
    setting = db.select().from(schema.notificationSettings)
      .where(and(
        eq(schema.notificationSettings.userId, user.id),
        isNull(schema.notificationSettings.calendarId)
      ))
      .get()
  }

  if (setting) {
    const updates: Record<string, any> = {}
    if (remindMinutes !== undefined) updates.remindMinutes = remindMinutes
    if (typeof enabled === 'boolean') updates.enabled = enabled

    db.update(schema.notificationSettings)
      .set(updates)
      .where(eq(schema.notificationSettings.id, setting.id))
      .run()
  } else {
    db.insert(schema.notificationSettings).values({
      userId: user.id,
      calendarId: calendarId || null,
      remindMinutes: remindMinutes || 15,
      enabled: enabled !== false,
    }).run()
  }

  return { ok: true }
})
