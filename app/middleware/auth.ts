export default defineNuxtRouteMiddleware(async (to) => {
  const { user, fetchUser } = useAuth()

  // Always try to fetch user if not yet loaded
  if (!user.value) {
    await fetchUser()
  }

  const publicPages = ['/login', '/register']

  if (!user.value && !publicPages.includes(to.path)) {
    return navigateTo('/login')
  }

  if (user.value && publicPages.includes(to.path)) {
    return navigateTo('/calendar')
  }
})
