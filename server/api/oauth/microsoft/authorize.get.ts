import { getUserFromEvent } from '~~/server/utils/auth'
import { getMicrosoftAuthUrl } from '~~/server/providers/microsoft'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  if (!config.microsoftClientId || !config.microsoftClientSecret) {
    throw createError({
      statusCode: 400,
      message: 'Microsoft OAuth non configuré. Renseignez NUXT_MICROSOFT_CLIENT_ID et NUXT_MICROSOFT_CLIENT_SECRET dans le fichier .env',
    })
  }

  const user = await getUserFromEvent(event)

  const state = Buffer.from(JSON.stringify({ userId: user.id })).toString('base64url')
  const url = getMicrosoftAuthUrl(state)

  return sendRedirect(event, url)
})
