import { getUserFromEvent } from '~~/server/utils/auth'
import { db, schema } from '~~/server/database'
import { eq } from 'drizzle-orm'
import { decryptJson, encryptJson } from '~~/server/utils/crypto'
import { deleteCalDAVEvent } from '~~/server/providers/caldav'
import { deleteGoogleEvent, refreshGoogleTokenIfNeeded } from '~~/server/providers/google'
import { deleteMicrosoftEvent, refreshMicrosoftToken } from '~~/server/providers/microsoft'

export default defineEventHandler(async (event) => {
  const user = await getUserFromEvent(event)
  const id = parseInt(getRouterParam(event, 'id') || '')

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

  const creds = decryptJson(account.credentialsEncrypted)

  switch (account.provider) {
    case 'caldav':
      await deleteCalDAVEvent(creds as any, cachedEvent.remoteId)
      break
    case 'google': {
      const gCreds = await refreshGoogleTokenIfNeeded(creds as any)
      if (gCreds !== creds) {
        db.update(schema.accounts)
          .set({ credentialsEncrypted: encryptJson(gCreds as any) })
          .where(eq(schema.accounts.id, account.id)).run()
      }
      await deleteGoogleEvent(gCreds, calendar.remoteId, cachedEvent.remoteId)
      break
    }
    case 'microsoft': {
      const mCreds = await refreshMicrosoftToken(creds as any)
      if (mCreds !== creds) {
        db.update(schema.accounts)
          .set({ credentialsEncrypted: encryptJson(mCreds as any) })
          .where(eq(schema.accounts.id, account.id)).run()
      }
      await deleteMicrosoftEvent(mCreds, cachedEvent.remoteId)
      break
    }
  }

  db.delete(schema.eventsCache).where(eq(schema.eventsCache.id, id)).run()

  return { ok: true }
})
