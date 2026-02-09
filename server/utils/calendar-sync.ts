import { db, schema } from '../database'
import { eq } from 'drizzle-orm'
import { decryptJson, encryptJson } from './crypto'
import { fetchCalDAVCalendars, fetchCalDAVEvents } from '../providers/caldav'
import { fetchGoogleCalendars, fetchGoogleEvents, refreshGoogleTokenIfNeeded } from '../providers/google'
import { fetchMicrosoftCalendars, fetchMicrosoftEvents, refreshMicrosoftToken } from '../providers/microsoft'
import type { CalendarInfo, CalendarEvent } from '../providers/caldav'

const DEFAULT_COLORS = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16']

export async function syncAccountCalendars(accountId: number) {
  const account = db.select().from(schema.accounts).where(eq(schema.accounts.id, accountId)).get()
  if (!account) throw new Error('Account not found')

  const creds = decryptJson(account.credentialsEncrypted)
  let calendarsInfo: CalendarInfo[] = []

  try {
    switch (account.provider) {
      case 'caldav':
        calendarsInfo = await fetchCalDAVCalendars(creds as any)
        break
      case 'google': {
        const gCreds = await refreshGoogleTokenIfNeeded(creds as any)
        if (gCreds !== creds) {
          db.update(schema.accounts)
            .set({ credentialsEncrypted: encryptJson(gCreds as any) })
            .where(eq(schema.accounts.id, accountId))
            .run()
        }
        calendarsInfo = await fetchGoogleCalendars(gCreds as any)
        break
      }
      case 'microsoft': {
        const mCreds = await refreshMicrosoftToken(creds as any)
        if (mCreds !== creds) {
          db.update(schema.accounts)
            .set({ credentialsEncrypted: encryptJson(mCreds as any) })
            .where(eq(schema.accounts.id, accountId))
            .run()
        }
        calendarsInfo = await fetchMicrosoftCalendars(mCreds as any)
        break
      }
    }
  } catch (err: any) {
    console.error(`Sync calendars failed for account ${accountId}:`, err.message)
    throw err
  }

  // Get existing calendars for this account
  const existing = db.select().from(schema.calendars).where(eq(schema.calendars.accountId, accountId)).all()
  const existingMap = new Map(existing.map((c) => [c.remoteId, c]))

  let colorIdx = existing.length

  for (const cal of calendarsInfo) {
    if (existingMap.has(cal.remoteId)) {
      // Update name if changed
      const ex = existingMap.get(cal.remoteId)!
      if (ex.name !== cal.name) {
        db.update(schema.calendars).set({ name: cal.name }).where(eq(schema.calendars.id, ex.id)).run()
      }
    } else {
      db.insert(schema.calendars).values({
        accountId,
        remoteId: cal.remoteId,
        name: cal.name,
        color: cal.color || DEFAULT_COLORS[colorIdx % DEFAULT_COLORS.length],
        visible: true,
      }).run()
      colorIdx++
    }
  }

  // Remove calendars that no longer exist remotely
  const remoteIds = new Set(calendarsInfo.map((c) => c.remoteId))
  for (const ex of existing) {
    if (!remoteIds.has(ex.remoteId)) {
      db.delete(schema.calendars).where(eq(schema.calendars.id, ex.id)).run()
    }
  }
}

export async function syncCalendarEvents(calendarId: number, startDate: string, endDate: string) {
  const calendar = db.select().from(schema.calendars).where(eq(schema.calendars.id, calendarId)).get()
  if (!calendar) return

  const account = db.select().from(schema.accounts).where(eq(schema.accounts.id, calendar.accountId)).get()
  if (!account) return

  const creds = decryptJson(account.credentialsEncrypted)
  let events: CalendarEvent[] = []

  try {
    switch (account.provider) {
      case 'caldav':
        events = await fetchCalDAVEvents(creds as any, calendar.remoteId, startDate, endDate)
        break
      case 'google': {
        const gCreds = await refreshGoogleTokenIfNeeded(creds as any)
        events = await fetchGoogleEvents(gCreds, calendar.remoteId, startDate, endDate)
        break
      }
      case 'microsoft': {
        const mCreds = await refreshMicrosoftToken(creds as any)
        events = await fetchMicrosoftEvents(mCreds, calendar.remoteId, startDate, endDate)
        break
      }
    }
  } catch (err: any) {
    console.error(`Sync events failed for calendar ${calendarId}:`, err.message)
    return
  }

  // Upsert events
  for (const ev of events) {
    const existing = db.select().from(schema.eventsCache)
      .where(eq(schema.eventsCache.calendarId, calendarId))
      .all()
      .find((e) => e.remoteId === ev.remoteId)

    if (existing) {
      db.update(schema.eventsCache).set({
        title: ev.title,
        description: ev.description,
        location: ev.location,
        startAt: ev.startAt,
        endAt: ev.endAt,
        allDay: ev.allDay,
        recurrenceRule: ev.recurrenceRule,
        rawData: ev.rawData,
        updatedAt: new Date(),
      }).where(eq(schema.eventsCache.id, existing.id)).run()
    } else {
      db.insert(schema.eventsCache).values({
        calendarId,
        remoteId: ev.remoteId,
        title: ev.title,
        description: ev.description,
        location: ev.location,
        startAt: ev.startAt,
        endAt: ev.endAt,
        allDay: ev.allDay,
        recurrenceRule: ev.recurrenceRule,
        rawData: ev.rawData,
      }).run()
    }
  }
}
