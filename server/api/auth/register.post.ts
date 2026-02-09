import { db, schema } from '~~/server/database'
import { hashPassword, signToken } from '~~/server/utils/auth'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)

  if (!body.email || !body.password || !body.displayName) {
    throw createError({ statusCode: 400, message: 'Email, mot de passe et nom requis' })
  }

  const email = body.email.trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw createError({ statusCode: 400, message: 'Email invalide' })
  }
  if (body.password.length < 8) {
    throw createError({ statusCode: 400, message: 'Le mot de passe doit contenir au moins 8 caractères' })
  }

  const existing = db.select().from(schema.users).where(eq(schema.users.email, email)).get()
  if (existing) {
    throw createError({ statusCode: 409, message: 'Cet email est déjà utilisé' })
  }

  const passwordHash = await hashPassword(body.password)
  const result = db.insert(schema.users).values({
    email,
    passwordHash,
    displayName: body.displayName.trim(),
  }).returning().get()

  const token = signToken({ userId: result.id, email: result.email })

  setCookie(event, 'auth_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 60 * 60 * 24 * 7, // 7 days
    path: '/',
  })

  return {
    user: {
      id: result.id,
      email: result.email,
      displayName: result.displayName,
    },
  }
})

import { eq } from 'drizzle-orm'
