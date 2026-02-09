import { getUserFromEvent } from '~~/server/utils/auth'
import { db, schema } from '~~/server/database'
import { eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const user = await getUserFromEvent(event)

  const accounts = db.select({
    id: schema.accounts.id,
    provider: schema.accounts.provider,
    label: schema.accounts.label,
    createdAt: schema.accounts.createdAt,
  }).from(schema.accounts).where(eq(schema.accounts.userId, user.id)).all()

  return { accounts }
})
