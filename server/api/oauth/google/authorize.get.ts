import { getUserFromEvent } from '~~/server/utils/auth'
import { getGoogleAuthUrl } from '~~/server/providers/google'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  if (!config.googleClientId || !config.googleClientSecret) {
    throw createError({
      statusCode: 400,
      message: 'Google OAuth non configuré. Renseignez NUXT_GOOGLE_CLIENT_ID et NUXT_GOOGLE_CLIENT_SECRET dans le fichier .env',
    })
  }

  const user = await getUserFromEvent(event)

  const state = Buffer.from(JSON.stringify({ userId: user.id })).toString('base64url')
  const url = getGoogleAuthUrl(state)

  return sendRedirect(event, url)
})
