import { getUserFromEvent } from '~~/server/utils/auth'

export default defineEventHandler(async (event) => {
  const user = await getUserFromEvent(event)
  return {
    user: {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
    },
  }
})
