import { getUserFromEvent } from '~~/server/utils/auth'
import { db, schema } from '~~/server/database'
import { eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const user = await getUserFromEvent(event)
  const body = await readBody(event)

  if (!body.endpoint || !body.keys) {
    throw createError({ statusCode: 400, message: 'Endpoint et clés requis' })
  }

  // Check if already subscribed with same endpoint
  const existing = db.select().from(schema.pushSubscriptions)
    .where(eq(schema.pushSubscriptions.userId, user.id))
    .all()
    .find((s) => s.endpoint === body.endpoint)

  if (existing) {
    return { ok: true, id: existing.id }
  }

  const result = db.insert(schema.pushSubscriptions).values({
    userId: user.id,
    endpoint: body.endpoint,
    keysJson: body.keys,
  }).returning().get()

  // Create default notification settings if none exist
  const settings = db.select().from(schema.notificationSettings)
    .where(eq(schema.notificationSettings.userId, user.id))
    .get()

  if (!settings) {
    db.insert(schema.notificationSettings).values({
      userId: user.id,
      calendarId: null,
      remindMinutes: 15,
      enabled: true,
    }).run()
  }

  return { ok: true, id: result.id }
})
