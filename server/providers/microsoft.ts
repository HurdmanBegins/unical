import { ConfidentialClientApplication } from '@azure/msal-node'
import { Client } from '@microsoft/microsoft-graph-client'
import type { CalendarInfo, CalendarEvent } from './caldav'

interface MicrosoftCredentials {
  accessToken: string
  refreshToken: string
  expiresAt: number
}

function getMsalClient() {
  const config = useRuntimeConfig()
  return new ConfidentialClientApplication({
    auth: {
      clientId: config.microsoftClientId,
      clientSecret: config.microsoftClientSecret,
      authority: `https://login.microsoftonline.com/${config.microsoftTenantId}`,
    },
  })
}

export function getMicrosoftAuthUrl(state: string): string {
  const config = useRuntimeConfig()
  const params = new URLSearchParams({
    client_id: config.microsoftClientId,
    response_type: 'code',
    redirect_uri: `${config.public.appUrl}/api/oauth/microsoft/callback`,
    scope: 'openid profile email Calendars.ReadWrite offline_access',
    state,
    response_mode: 'query',
  })
  return `https://login.microsoftonline.com/${config.microsoftTenantId}/oauth2/v2.0/authorize?${params}`
}

export async function exchangeMicrosoftCode(code: string): Promise<{
  credentials: MicrosoftCredentials
  email: string
}> {
  const config = useRuntimeConfig()
  const msalClient = getMsalClient()

  const result = await msalClient.acquireTokenByCode({
    code,
    scopes: ['Calendars.ReadWrite', 'User.Read'],
    redirectUri: `${config.public.appUrl}/api/oauth/microsoft/callback`,
  })

  const graphClient = Client.init({
    authProvider: (done) => done(null, result.accessToken),
  })
  const me = await graphClient.api('/me').select('mail,userPrincipalName').get()

  return {
    credentials: {
      accessToken: result.accessToken,
      refreshToken: '', // MSAL handles refresh internally via cache
      expiresAt: result.expiresOn?.getTime() || Date.now() + 3600000,
    },
    email: me.mail || me.userPrincipalName || 'Outlook',
  }
}

function getGraphClient(creds: MicrosoftCredentials) {
  return Client.init({
    authProvider: (done) => done(null, creds.accessToken),
  })
}

export async function fetchMicrosoftCalendars(creds: MicrosoftCredentials): Promise<CalendarInfo[]> {
  const client = getGraphClient(creds)
  const result = await client.api('/me/calendars').select('id,name,color').get()

  return (result.value || []).map((cal: any) => ({
    remoteId: cal.id,
    name: cal.name || 'Calendrier',
    color: graphColorToHex(cal.color),
  }))
}

export async function fetchMicrosoftEvents(
  creds: MicrosoftCredentials,
  calendarId: string,
  startDate: string,
  endDate: string
): Promise<CalendarEvent[]> {
  const client = getGraphClient(creds)

  const result = await client
    .api(`/me/calendars/${calendarId}/calendarView`)
    .query({
      startDateTime: new Date(startDate).toISOString(),
      endDateTime: new Date(endDate).toISOString(),
      $top: 500,
      $select: 'id,subject,bodyPreview,location,start,end,isAllDay,recurrence',
    })
    .get()

  return (result.value || []).map((ev: any) => ({
    remoteId: ev.id,
    title: ev.subject || '(Sans titre)',
    description: ev.bodyPreview || undefined,
    location: ev.location?.displayName || undefined,
    startAt: ev.start?.dateTime ? ev.start.dateTime + 'Z' : '',
    endAt: ev.end?.dateTime ? ev.end.dateTime + 'Z' : '',
    allDay: ev.isAllDay || false,
    recurrenceRule: ev.recurrence ? JSON.stringify(ev.recurrence) : undefined,
    rawData: JSON.stringify(ev),
  }))
}

// --- Write operations ---

function buildGraphEventBody(eventData: { title: string; startAt: string; endAt: string; allDay: boolean; description?: string; location?: string }) {
  const body: any = {
    subject: eventData.title,
    isAllDay: eventData.allDay,
  }
  if (eventData.description) {
    body.body = { contentType: 'text', content: eventData.description }
  }
  if (eventData.location) {
    body.location = { displayName: eventData.location }
  }
  if (eventData.allDay) {
    body.start = { dateTime: eventData.startAt.slice(0, 10) + 'T00:00:00', timeZone: 'UTC' }
    body.end = { dateTime: eventData.endAt.slice(0, 10) + 'T00:00:00', timeZone: 'UTC' }
  } else {
    body.start = { dateTime: eventData.startAt.replace('Z', ''), timeZone: 'UTC' }
    body.end = { dateTime: eventData.endAt.replace('Z', ''), timeZone: 'UTC' }
  }
  return body
}

export async function createMicrosoftEvent(
  creds: MicrosoftCredentials,
  calendarId: string,
  eventData: { title: string; startAt: string; endAt: string; allDay: boolean; description?: string; location?: string }
): Promise<string> {
  const client = getGraphClient(creds)
  const result = await client.api(`/me/calendars/${calendarId}/events`).post(buildGraphEventBody(eventData))
  return result.id
}

export async function updateMicrosoftEvent(
  creds: MicrosoftCredentials,
  eventId: string,
  eventData: { title: string; startAt: string; endAt: string; allDay: boolean; description?: string; location?: string }
): Promise<void> {
  const client = getGraphClient(creds)
  await client.api(`/me/events/${eventId}`).patch(buildGraphEventBody(eventData))
}

export async function deleteMicrosoftEvent(
  creds: MicrosoftCredentials,
  eventId: string
): Promise<void> {
  const client = getGraphClient(creds)
  await client.api(`/me/events/${eventId}`).delete()
}

export async function refreshMicrosoftToken(creds: MicrosoftCredentials): Promise<MicrosoftCredentials> {
  if (Date.now() < creds.expiresAt - 60000) {
    return creds
  }

  const config = useRuntimeConfig()
  const msalClient = getMsalClient()

  try {
    const result = await msalClient.acquireTokenByRefreshToken({
      refreshToken: creds.refreshToken,
      scopes: ['Calendars.ReadWrite', 'User.Read'],
    })
    if (!result) return creds

    return {
      accessToken: result.accessToken,
      refreshToken: creds.refreshToken,
      expiresAt: result.expiresOn?.getTime() || Date.now() + 3600000,
    }
  } catch {
    return creds
  }
}

const GRAPH_COLORS: Record<string, string> = {
  auto: '#3b82f6',
  lightBlue: '#60a5fa',
  lightGreen: '#4ade80',
  lightOrange: '#fb923c',
  lightGray: '#9ca3af',
  lightYellow: '#facc15',
  lightTeal: '#2dd4bf',
  lightPink: '#f472b6',
  lightBrown: '#a8896c',
  lightRed: '#f87171',
  maxColor: '#3b82f6',
}

function graphColorToHex(color: string): string | undefined {
  return GRAPH_COLORS[color] || undefined
}
