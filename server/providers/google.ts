import { google } from 'googleapis'
import type { CalendarInfo, CalendarEvent } from './caldav'

interface GoogleCredentials {
  accessToken: string
  refreshToken: string
  expiresAt: number
}

function getOAuth2Client() {
  const config = useRuntimeConfig()
  return new google.auth.OAuth2(
    config.googleClientId,
    config.googleClientSecret,
    `${config.public.appUrl}/api/oauth/google/callback`
  )
}

export function getGoogleAuthUrl(state: string): string {
  const client = getOAuth2Client()
  return client.generateAuthUrl({
    access_type: 'offline',
    scope: [
      'https://www.googleapis.com/auth/calendar',
      'https://www.googleapis.com/auth/userinfo.email',
    ],
    state,
    prompt: 'consent',
  })
}

export async function exchangeGoogleCode(code: string): Promise<{
  credentials: GoogleCredentials
  email: string
}> {
  const client = getOAuth2Client()
  const { tokens } = await client.getToken(code)
  client.setCredentials(tokens)

  const oauth2 = google.oauth2({ version: 'v2', auth: client })
  const { data: userInfo } = await oauth2.userinfo.get()

  return {
    credentials: {
      accessToken: tokens.access_token!,
      refreshToken: tokens.refresh_token!,
      expiresAt: tokens.expiry_date || Date.now() + 3600000,
    },
    email: userInfo.email || 'Google Calendar',
  }
}

function getAuthenticatedClient(creds: GoogleCredentials) {
  const client = getOAuth2Client()
  client.setCredentials({
    access_token: creds.accessToken,
    refresh_token: creds.refreshToken,
    expiry_date: creds.expiresAt,
  })
  return client
}

export async function fetchGoogleCalendars(creds: GoogleCredentials): Promise<CalendarInfo[]> {
  const auth = getAuthenticatedClient(creds)
  const calendar = google.calendar({ version: 'v3', auth })
  const { data } = await calendar.calendarList.list()

  return (data.items || []).map((cal) => ({
    remoteId: cal.id!,
    name: cal.summary || 'Calendrier',
    color: cal.backgroundColor || undefined,
  }))
}

export async function fetchGoogleEvents(
  creds: GoogleCredentials,
  calendarId: string,
  startDate: string,
  endDate: string
): Promise<CalendarEvent[]> {
  const auth = getAuthenticatedClient(creds)
  const calendar = google.calendar({ version: 'v3', auth })

  const { data } = await calendar.events.list({
    calendarId,
    timeMin: new Date(startDate).toISOString(),
    timeMax: new Date(endDate).toISOString(),
    singleEvents: true,
    orderBy: 'startTime',
    maxResults: 2500,
  })

  return (data.items || []).map((ev) => ({
    remoteId: ev.id!,
    title: ev.summary || '(Sans titre)',
    description: ev.description || undefined,
    location: ev.location || undefined,
    startAt: ev.start?.dateTime || ev.start?.date || '',
    endAt: ev.end?.dateTime || ev.end?.date || '',
    allDay: !ev.start?.dateTime,
    recurrenceRule: ev.recurrence?.[0]?.replace('RRULE:', '') || undefined,
    rawData: JSON.stringify(ev),
  }))
}

// --- Write operations ---

export async function createGoogleEvent(
  creds: GoogleCredentials,
  calendarId: string,
  eventData: { title: string; startAt: string; endAt: string; allDay: boolean; description?: string; location?: string }
): Promise<string> {
  const auth = getAuthenticatedClient(creds)
  const cal = google.calendar({ version: 'v3', auth })

  const resource: any = {
    summary: eventData.title,
    description: eventData.description,
    location: eventData.location,
  }
  if (eventData.allDay) {
    resource.start = { date: eventData.startAt.slice(0, 10) }
    resource.end = { date: eventData.endAt.slice(0, 10) }
  } else {
    resource.start = { dateTime: eventData.startAt }
    resource.end = { dateTime: eventData.endAt }
  }

  const { data } = await cal.events.insert({ calendarId, requestBody: resource })
  return data.id!
}

export async function updateGoogleEvent(
  creds: GoogleCredentials,
  calendarId: string,
  eventId: string,
  eventData: { title: string; startAt: string; endAt: string; allDay: boolean; description?: string; location?: string }
): Promise<void> {
  const auth = getAuthenticatedClient(creds)
  const cal = google.calendar({ version: 'v3', auth })

  const resource: any = {
    summary: eventData.title,
    description: eventData.description,
    location: eventData.location,
  }
  if (eventData.allDay) {
    resource.start = { date: eventData.startAt.slice(0, 10) }
    resource.end = { date: eventData.endAt.slice(0, 10) }
  } else {
    resource.start = { dateTime: eventData.startAt }
    resource.end = { dateTime: eventData.endAt }
  }

  await cal.events.update({ calendarId, eventId, requestBody: resource })
}

export async function deleteGoogleEvent(
  creds: GoogleCredentials,
  calendarId: string,
  eventId: string
): Promise<void> {
  const auth = getAuthenticatedClient(creds)
  const cal = google.calendar({ version: 'v3', auth })
  await cal.events.delete({ calendarId, eventId })
}

export async function refreshGoogleTokenIfNeeded(creds: GoogleCredentials): Promise<GoogleCredentials> {
  if (Date.now() < creds.expiresAt - 60000) {
    return creds
  }

  const client = getAuthenticatedClient(creds)
  const { credentials } = await client.refreshAccessToken()

  return {
    accessToken: credentials.access_token!,
    refreshToken: credentials.refresh_token || creds.refreshToken,
    expiresAt: credentials.expiry_date || Date.now() + 3600000,
  }
}
