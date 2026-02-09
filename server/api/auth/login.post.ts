import { db, schema } from '~~/server/database'
import { verifyPassword, signToken } from '~~/server/utils/auth'
import { eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)

  if (!body.email || !body.password) {
    throw createError({ statusCode: 400, message: 'Email et mot de passe requis' })
  }

  const email = body.email.trim().toLowerCase()
  const user = db.select().from(schema.users).where(eq(schema.users.email, email)).get()

  if (!user) {
    throw createError({ statusCode: 401, message: 'Identifiants incorrects' })
  }

  const valid = await verifyPassword(body.password, user.passwordHash)
  if (!valid) {
    throw createError({ statusCode: 401, message: 'Identifiants incorrects' })
  }

  const token = signToken({ userId: user.id, email: user.email })

  setCookie(event, 'auth_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 60 * 60 * 24 * 7,
    path: '/',
  })

  return {
    user: {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
    },
  }
})
