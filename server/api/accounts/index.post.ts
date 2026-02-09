import { getUserFromEvent } from '~~/server/utils/auth'
import { encryptJson } from '~~/server/utils/crypto'
import { db, schema } from '~~/server/database'
import { syncAccountCalendars } from '~~/server/utils/calendar-sync'

export default defineEventHandler(async (event) => {
  const user = await getUserFromEvent(event)
  const body = await readBody(event)

  if (!body.provider || !body.label) {
    throw createError({ statusCode: 400, message: 'Provider et label requis' })
  }

  if (body.provider !== 'caldav') {
    throw createError({ statusCode: 400, message: 'Utilisez les routes OAuth pour Google et Microsoft' })
  }

  if (!body.serverUrl || !body.username || !body.password) {
    throw createError({ statusCode: 400, message: 'URL serveur, utilisateur et mot de passe requis pour CalDAV' })
  }

  const credentials = encryptJson({
    serverUrl: body.serverUrl,
    username: body.username,
    password: body.password,
  })

  const account = db.insert(schema.accounts).values({
    userId: user.id,
    provider: 'caldav',
    label: body.label,
    credentialsEncrypted: credentials,
  }).returning().get()

  // Sync calendars immediately
  try {
    await syncAccountCalendars(account.id)
  } catch (err: any) {
    // If sync fails, delete the account and return error
    db.delete(schema.accounts).where(eq(schema.accounts.id, account.id)).run()
    throw createError({
      statusCode: 422,
      message: `Impossible de se connecter au serveur CalDAV: ${err.message}`,
    })
  }

  return {
    account: {
      id: account.id,
      provider: account.provider,
      label: account.label,
    },
  }
})

import { eq } from 'drizzle-orm'
