import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import type { H3Event } from 'h3'
import { db, schema } from '../database'
import { eq } from 'drizzle-orm'

const BCRYPT_ROUNDS = 12

export interface JwtPayload {
  userId: number
  email: string
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS)
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

export function signToken(payload: JwtPayload): string {
  const secret = useRuntimeConfig().jwtSecret
  return jwt.sign(payload, secret, { expiresIn: '7d' })
}

export function verifyToken(token: string): JwtPayload {
  const secret = useRuntimeConfig().jwtSecret
  return jwt.verify(token, secret) as JwtPayload
}

export async function getUserFromEvent(event: H3Event) {
  const token = getCookie(event, 'auth_token')
  if (!token) {
    throw createError({ statusCode: 401, message: 'Non authentifié' })
  }

  try {
    const payload = verifyToken(token)
    const user = db.select().from(schema.users).where(eq(schema.users.id, payload.userId)).get()
    if (!user) {
      throw createError({ statusCode: 401, message: 'Utilisateur introuvable' })
    }
    return user
  } catch (err: any) {
    if (err.statusCode === 401) throw err
    throw createError({ statusCode: 401, message: 'Token invalide' })
  }
}
