import { getUserFromEvent } from '~~/server/utils/auth'
import { db, schema } from '~~/server/database'
import { eq } from 'drizzle-orm'
import { decryptJson, encryptJson } from '~~/server/utils/crypto'
import { updateCalDAVEvent } from '~~/server/providers/caldav'
import { updateGoogleEvent, refreshGoogleTokenIfNeeded } from '~~/server/providers/google'
import { updateMicrosoftEvent, refreshMicrosoftToken } from '~~/server/providers/microsoft'

export default defineEventHandler(async (event) => {
  const user = await getUserFromEvent(event)
  const id = parseInt(getRouterParam(event, 'id') || '')
  const body = await readBody(event)

  if (isNaN(id)) throw createError({ statusCode: 400, message: 'ID invalide' })

  const cachedEvent = db.select().from(schema.eventsCache).where(eq(schema.eventsCache.id, id)).get()
  if (!cachedEvent) throw createError({ statusCode: 404, message: 'Événement introuvable' })

  const calendar = db.select().from(schema.calendars).where(eq(schema.calendars.id, cachedEvent.calendarId)).get()
  if (!calendar) throw createError({ statusCode: 404, message: 'Calendrier introuvable' })

  const account = db.select().from(schema.accounts).where(eq(schema.accounts.id, calendar.accountId)).get()
  if (!account || account.userId !== user.id) {
    throw createError({ statusCode: 403, message: 'Accès refusé' })
  }

  if (calendar.readOnly) {
    throw createError({ statusCode: 403, message: 'Calendrier en lecture seule' })
  }

  // Build local updates
  const updates: Record<string, any> = {}
  if (body.title !== undefined) updates.title = body.title
  if (body.startAt !== undefined) updates.startAt = body.startAt
  if (body.endAt !== undefined) updates.endAt = body.endAt
  if (body.allDay !== undefined) updates.allDay = body.allDay
  if (body.description !== undefined) updates.description = body.description
  if (body.location !== undefined) updates.location = body.location

  if (Object.keys(updates).length === 0) {
    throw createError({ statusCode: 400, message: 'Aucune modification fournie' })
  }

  // Merged data for provider
  const merged = {
    uid: cachedEvent.remoteId,
    title: updates.title ?? cachedEvent.title,
    startAt: updates.startAt ?? cachedEvent.startAt,
    endAt: updates.endAt ?? cachedEvent.endAt,
    allDay: updates.allDay ?? cachedEvent.allDay,
    description: updates.description ?? cachedEvent.description ?? undefined,
    location: updates.location ?? cachedEvent.location ?? undefined,
  }

  const creds = decryptJson(account.credentialsEncrypted)

  switch (account.provider) {
    case 'caldav':
      await updateCalDAVEvent(creds as any, cachedEvent.remoteId, merged)
      break
    case 'google': {
      const gCreds = await refreshGoogleTokenIfNeeded(creds as any)
      if (gCreds !== creds) {
        db.update(schema.accounts)
          .set({ credentialsEncrypted: encryptJson(gCreds as any) })
          .where(eq(schema.accounts.id, account.id)).run()
      }
      await updateGoogleEvent(gCreds, calendar.remoteId, cachedEvent.remoteId, merged)
      break
    }
    case 'microsoft': {
      const mCreds = await refreshMicrosoftToken(creds as any)
      if (mCreds !== creds) {
        db.update(schema.accounts)
          .set({ credentialsEncrypted: encryptJson(mCreds as any) })
          .where(eq(schema.accounts.id, account.id)).run()
      }
      await updateMicrosoftEvent(mCreds, cachedEvent.remoteId, merged)
      break
    }
  }

  updates.updatedAt = new Date()
  db.update(schema.eventsCache).set(updates).where(eq(schema.eventsCache.id, id)).run()

  return { ok: true }
})
