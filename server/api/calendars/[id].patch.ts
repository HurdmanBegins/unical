import { getUserFromEvent } from '~~/server/utils/auth'
import { db, schema } from '~~/server/database'
import { eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const user = await getUserFromEvent(event)
  const id = parseInt(getRouterParam(event, 'id') || '')
  const body = await readBody(event)

  if (isNaN(id)) {
    throw createError({ statusCode: 400, message: 'ID invalide' })
  }

  // Verify ownership: calendar → account → user
  const calendar = db.select().from(schema.calendars).where(eq(schema.calendars.id, id)).get()
  if (!calendar) {
    throw createError({ statusCode: 404, message: 'Calendrier introuvable' })
  }

  const account = db.select().from(schema.accounts).where(eq(schema.accounts.id, calendar.accountId)).get()
  if (!account || account.userId !== user.id) {
    throw createError({ statusCode: 403, message: 'Accès refusé' })
  }

  const updates: Record<string, any> = {}
  if (typeof body.visible === 'boolean') updates.visible = body.visible
  if (typeof body.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(body.color)) updates.color = body.color
  if (typeof body.readOnly === 'boolean') updates.readOnly = body.readOnly

  if (Object.keys(updates).length === 0) {
    throw createError({ statusCode: 400, message: 'Aucune modification fournie' })
  }

  db.update(schema.calendars).set(updates).where(eq(schema.calendars.id, id)).run()

  return { ok: true }
})
