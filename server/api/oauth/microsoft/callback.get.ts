import { db, schema } from '~~/server/database'
import { encryptJson } from '~~/server/utils/crypto'
import { exchangeMicrosoftCode } from '~~/server/providers/microsoft'
import { syncAccountCalendars } from '~~/server/utils/calendar-sync'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const code = query.code as string
  const state = query.state as string

  if (!code || !state) {
    throw createError({ statusCode: 400, message: 'Paramètres OAuth manquants' })
  }

  let userId: number
  try {
    const decoded = JSON.parse(Buffer.from(state, 'base64url').toString())
    userId = decoded.userId
  } catch {
    throw createError({ statusCode: 400, message: 'State invalide' })
  }

  const { credentials, email } = await exchangeMicrosoftCode(code)

  const account = db.insert(schema.accounts).values({
    userId,
    provider: 'microsoft',
    label: `Outlook - ${email}`,
    credentialsEncrypted: encryptJson(credentials as any),
  }).returning().get()

  try {
    await syncAccountCalendars(account.id)
  } catch (err: any) {
    console.error('Microsoft calendar sync failed:', err.message)
  }

  return sendRedirect(event, '/settings?success=microsoft')
})
