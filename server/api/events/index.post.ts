import { getUserFromEvent } from '~~/server/utils/auth'
import { db, schema } from '~~/server/database'
import { eq } from 'drizzle-orm'
import { decryptJson, encryptJson } from '~~/server/utils/crypto'
import { createCalDAVEvent } from '~~/server/providers/caldav'
import { createGoogleEvent, refreshGoogleTokenIfNeeded } from '~~/server/providers/google'
import { createMicrosoftEvent, refreshMicrosoftToken } from '~~/server/providers/microsoft'
import { randomUUID } from 'crypto'

export default defineEventHandler(async (event) => {
  const user = await getUserFromEvent(event)
  const body = await readBody(event)

  const { calendarId, title, startAt, endAt, allDay } = body
  if (!calendarId || !startAt || !endAt) {
    throw createError({ statusCode: 400, message: 'calendarId, startAt, endAt requis' })
  }

  // Verify ownership
  const calendar = db.select().from(schema.calendars).where(eq(schema.calendars.id, calendarId)).get()
  if (!calendar) throw createError({ statusCode: 404, message: 'Calendrier introuvable' })

  const account = db.select().from(schema.accounts).where(eq(schema.accounts.id, calendar.accountId)).get()
  if (!account || account.userId !== user.id) {
    throw createError({ statusCode: 403, message: 'Accès refusé' })
  }

  if (calendar.readOnly) {
    throw createError({ statusCode: 403, message: 'Calendrier en lecture seule' })
  }

  const creds = decryptJson(account.credentialsEncrypted)
  const uid = randomUUID()
  let remoteId = uid

  const eventData = {
    uid,
    title: title || '(Sans titre)',
    startAt,
    endAt,
    allDay: allDay || false,
    description: body.description || undefined,
    location: body.location || undefined,
  }

  // Write to provider
  switch (account.provider) {
    case 'caldav':
      remoteId = await createCalDAVEvent(creds as any, calendar.remoteId, eventData)
      break
    case 'google': {
      const gCreds = await refreshGoogleTokenIfNeeded(creds as any)
      if (gCreds !== creds) {
        db.update(schema.accounts)
          .set({ credentialsEncrypted: encryptJson(gCreds as any) })
          .where(eq(schema.accounts.id, account.id)).run()
      }
      remoteId = await createGoogleEvent(gCreds, calendar.remoteId, eventData)
      break
    }
    case 'microsoft': {
      const mCreds = await refreshMicrosoftToken(creds as any)
      if (mCreds !== creds) {
        db.update(schema.accounts)
          .set({ credentialsEncrypted: encryptJson(mCreds as any) })
          .where(eq(schema.accounts.id, account.id)).run()
      }
      remoteId = await createMicrosoftEvent(mCreds, calendar.remoteId, eventData)
      break
    }
  }

  // Insert into local cache
  db.insert(schema.eventsCache).values({
    calendarId,
    remoteId,
    title: eventData.title,
    description: eventData.description,
    location: eventData.location,
    startAt: eventData.startAt,
    endAt: eventData.endAt,
    allDay: eventData.allDay,
  }).run()

  return { ok: true }
})
