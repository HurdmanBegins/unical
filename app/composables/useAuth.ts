interface User {
  id: number
  email: string
  displayName: string
}

const user = ref<User | null>(null)
const loading = ref(true)

export function useAuth() {
  async function fetchUser() {
    try {
      loading.value = true
      const data = await $fetch('/api/auth/me')
      user.value = data.user
    } catch {
      user.value = null
    } finally {
      loading.value = false
    }
  }

  async function login(email: string, password: string) {
    const data = await $fetch('/api/auth/login', {
      method: 'POST',
      body: { email, password },
    })
    user.value = data.user
    await navigateTo('/calendar')
  }

  async function register(email: string, password: string, displayName: string) {
    const data = await $fetch('/api/auth/register', {
      method: 'POST',
      body: { email, password, displayName },
    })
    user.value = data.user
    await navigateTo('/calendar')
  }

  async function logout() {
    await $fetch('/api/auth/logout', { method: 'POST' })
    user.value = null
    await navigateTo('/login')
  }

  return {
    user: readonly(user),
    loading: readonly(loading),
    fetchUser,
    login,
    register,
    logout,
  }
}
