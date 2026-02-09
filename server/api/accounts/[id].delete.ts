import { getUserFromEvent } from '~~/server/utils/auth'
import { db, schema } from '~~/server/database'
import { eq, and } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const user = await getUserFromEvent(event)
  const id = parseInt(getRouterParam(event, 'id') || '')

  if (isNaN(id)) {
    throw createError({ statusCode: 400, message: 'ID invalide' })
  }

  const account = db.select().from(schema.accounts)
    .where(and(eq(schema.accounts.id, id), eq(schema.accounts.userId, user.id)))
    .get()

  if (!account) {
    throw createError({ statusCode: 404, message: 'Compte introuvable' })
  }

  db.delete(schema.accounts).where(eq(schema.accounts.id, id)).run()

  return { ok: true }
})
