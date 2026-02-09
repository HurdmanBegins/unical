import { DAVClient } from 'tsdav'

interface CalDAVCredentials {
  serverUrl: string
  username: string
  password: string
}

export interface CalendarInfo {
  remoteId: string
  name: string
  color?: string
}

export interface CalendarEvent {
  remoteId: string
  title: string
  description?: string
  location?: string
  startAt: string
  endAt: string
  allDay: boolean
  recurrenceRule?: string
  rawData?: string
}

export async function createCalDAVClient(creds: CalDAVCredentials) {
  const client = new DAVClient({
    serverUrl: creds.serverUrl,
    credentials: {
      username: creds.username,
      password: creds.password,
    },
    authMethod: 'Basic',
    defaultAccountType: 'caldav',
  })

  await client.login()
  return client
}

export async function fetchCalDAVCalendars(creds: CalDAVCredentials): Promise<CalendarInfo[]> {
  const client = await createCalDAVClient(creds)
  const calendars = await client.fetchCalendars()

  return calendars.map((cal) => ({
    remoteId: cal.url,
    name: cal.displayName || 'Calendrier',
    color: extractColor(cal),
  }))
}

export async function fetchCalDAVEvents(
  creds: CalDAVCredentials,
  calendarUrl: string,
  startDate: string,
  endDate: string
): Promise<CalendarEvent[]> {
  const client = await createCalDAVClient(creds)
  const calendars = await client.fetchCalendars()
  const calendar = calendars.find((c) => c.url === calendarUrl)

  if (!calendar) return []

  const objects = await client.fetchCalendarObjects({
    calendar,
    timeRange: {
      start: startDate,
      end: endDate,
    },
  })

  const events: CalendarEvent[] = []

  for (const obj of objects) {
    if (!obj.data) continue
    const parsed = parseICS(obj.data)
    if (parsed) {
      events.push({
        ...parsed,
        remoteId: obj.url || parsed.remoteId,
        rawData: obj.data,
      })
    }
  }

  return events
}

function parseICS(icsData: string): Omit<CalendarEvent, 'rawData'> | null {
  // Extract only the VEVENT block to avoid matching VTIMEZONE fields
  const veventMatch = icsData.match(/BEGIN:VEVENT[\s\S]*?END:VEVENT/)
  if (!veventMatch) return null
  const veventData = veventMatch[0]
  const unfolded = veventData.replace(/\r?\n[ \t]/g, '')

  const getField = (name: string): string | undefined => {
    const regex = new RegExp(`^${name}[;:](.*)$`, 'm')
    const match = unfolded.match(regex)
    if (!match) return undefined
    const value = match[1]
    const colonIdx = value.indexOf(':')
    if (name === 'DTSTART' || name === 'DTEND') {
      return colonIdx > -1 ? value.substring(colonIdx + 1) : value
    }
    return value
  }

  // Extract TZID from DTSTART if present (e.g. DTSTART;TZID=Europe/Paris:20240201T140000)
  const getTZID = (name: string): string | undefined => {
    const regex = new RegExp(`^${name};[^:]*TZID=([^;:]+)`, 'm')
    const match = unfolded.match(regex)
    return match?.[1]
  }

  const uid = getField('UID')
  const summary = getField('SUMMARY')
  const dtstart = getField('DTSTART')
  const dtend = getField('DTEND')
  const description = getField('DESCRIPTION')
  const location = getField('LOCATION')
  const rrule = getField('RRULE')
  const tzid = getTZID('DTSTART')

  if (!dtstart) return null

  const allDay = dtstart.length === 8 // YYYYMMDD format
  const startAt = parseICSDate(dtstart, tzid)
  const endAt = dtend ? parseICSDate(dtend, tzid) : startAt

  return {
    remoteId: uid || '',
    title: summary || '(Sans titre)',
    description: description?.replace(/\\n/g, '\n').replace(/\\,/g, ','),
    location: location?.replace(/\\,/g, ','),
    startAt,
    endAt,
    allDay,
    recurrenceRule: rrule,
  }
}

function parseICSDate(dt: string, _tzid?: string): string {
  // YYYYMMDD (all-day)
  if (dt.length === 8) {
    return `${dt.slice(0, 4)}-${dt.slice(4, 6)}-${dt.slice(6, 8)}`
  }

  const clean = dt.replace(/[TZ]/g, '')
  const year = clean.slice(0, 4)
  const month = clean.slice(4, 6)
  const day = clean.slice(6, 8)
  const hour = clean.slice(8, 10) || '00'
  const min = clean.slice(10, 12) || '00'
  const sec = clean.slice(12, 14) || '00'

  const iso = `${year}-${month}-${day}T${hour}:${min}:${sec}`
  // UTC dates (ending in Z) keep the Z suffix
  // TZID and floating dates are returned as-is (treated as local time by FullCalendar)
  return dt.endsWith('Z') ? iso + 'Z' : iso
}

// --- Write operations ---

function buildICSString(params: {
  uid: string
  title: string
  startAt: string
  endAt: string
  allDay: boolean
  description?: string
  location?: string
}): string {
  const now = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const formatDT = (iso: string, allDay: boolean) => {
    if (allDay) return iso.replace(/-/g, '').slice(0, 8)
    return iso.replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  }

  const dtstart = params.allDay
    ? `DTSTART;VALUE=DATE:${formatDT(params.startAt, true)}`
    : `DTSTART:${formatDT(params.startAt, false)}`
  const dtend = params.allDay
    ? `DTEND;VALUE=DATE:${formatDT(params.endAt, true)}`
    : `DTEND:${formatDT(params.endAt, false)}`

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//UniCal//EN',
    'BEGIN:VEVENT',
    `UID:${params.uid}`,
    `DTSTAMP:${now}`,
    dtstart,
    dtend,
    `SUMMARY:${(params.title || '(Sans titre)').replace(/,/g, '\\,')}`,
  ]
  if (params.description) {
    lines.push(`DESCRIPTION:${params.description.replace(/\n/g, '\\n').replace(/,/g, '\\,')}`)
  }
  if (params.location) {
    lines.push(`LOCATION:${params.location.replace(/,/g, '\\,')}`)
  }
  lines.push('END:VEVENT', 'END:VCALENDAR')
  return lines.join('\r\n')
}

export interface EventWriteData {
  uid: string
  title: string
  startAt: string
  endAt: string
  allDay: boolean
  description?: string
  location?: string
}

export async function createCalDAVEvent(
  creds: CalDAVCredentials,
  calendarUrl: string,
  eventData: EventWriteData
): Promise<string> {
  const client = await createCalDAVClient(creds)
  const calendars = await client.fetchCalendars()
  const calendar = calendars.find((c) => c.url === calendarUrl)
  if (!calendar) throw new Error('Calendrier introuvable sur le serveur CalDAV')

  const icsString = buildICSString(eventData)
  await client.createCalendarObject({
    calendar,
    iCalString: icsString,
    filename: `${eventData.uid}.ics`,
  })
  return `${calendarUrl}${eventData.uid}.ics`
}

export async function updateCalDAVEvent(
  creds: CalDAVCredentials,
  eventUrl: string,
  eventData: EventWriteData
): Promise<void> {
  const client = await createCalDAVClient(creds)
  const icsString = buildICSString(eventData)

  await client.updateCalendarObject({
    calendarObject: {
      url: eventUrl,
      data: icsString,
    },
  })
}

export async function deleteCalDAVEvent(
  creds: CalDAVCredentials,
  eventUrl: string
): Promise<void> {
  const client = await createCalDAVClient(creds)
  await client.deleteCalendarObject({
    calendarObject: {
      url: eventUrl,
    },
  })
}

function extractColor(cal: any): string | undefined {
  // Some CalDAV servers provide calendar color in props
  if (cal.calendarColor) return cal.calendarColor
  if (cal.props?.['calendar-color']) return cal.props['calendar-color']
  return undefined
}
