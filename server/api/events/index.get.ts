import { getUserFromEvent } from '~~/server/utils/auth'
import { db, schema } from '~~/server/database'
import { eq, and, gte, lte } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const user = await getUserFromEvent(event)
  const query = getQuery(event)

  const start = query.start as string
  const end = query.end as string

  if (!start || !end) {
    throw createError({ statusCode: 400, message: 'Paramètres start et end requis' })
  }

  // Get all user's accounts
  const accounts = db.select().from(schema.accounts)
    .where(eq(schema.accounts.userId, user.id))
    .all()

  if (accounts.length === 0) {
    return { events: [] }
  }

  const accountIds = accounts.map((a) => a.id)

  // Get all calendars for these accounts
  const calendars = db.select().from(schema.calendars).all()
    .filter((c) => accountIds.includes(c.accountId))

  if (calendars.length === 0) {
    return { events: [] }
  }

  // Build calendar lookup map
  const calMap = new Map(calendars.map((c) => [c.id, c]))
  const calendarIds = calendars.map((c) => c.id)

  // Get all cached events in date range for these calendars
  const allEvents = db.select().from(schema.eventsCache).all()
    .filter((e) => {
      if (!calendarIds.includes(e.calendarId)) return false
      // Date range overlap check
      return e.startAt <= end && e.endAt >= start
    })

  const result = allEvents.map((ev) => {
    const cal = calMap.get(ev.calendarId)
    return {
      id: ev.id,
      calendarId: ev.calendarId,
      title: ev.title,
      start: ev.startAt,
      end: ev.endAt,
      allDay: ev.allDay,
      description: ev.description,
      location: ev.location,
      color: cal?.color || '#3b82f6',
      calendarName: cal?.name || '',
      visible: cal?.visible ?? true,
      readOnly: cal?.readOnly ?? false,
    }
  }).filter((ev) => ev.visible)

  return { events: result }
})
