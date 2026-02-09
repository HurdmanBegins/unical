<script setup lang="ts">
definePageMeta({ layout: 'auth', middleware: 'auth' })

const { login } = useAuth()
const email = ref('')
const password = ref('')
const error = ref('')
const submitting = ref(false)

async function handleSubmit() {
  error.value = ''
  submitting.value = true
  try {
    await login(email.value, password.value)
  } catch (err: any) {
    error.value = err.data?.statusMessage || 'Erreur de connexion'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div>
    <h2 class="text-xl font-semibold mb-6 text-center">Connexion</h2>

    <div v-if="error" class="mb-4 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-700 dark:text-red-300">
      {{ error }}
    </div>

    <form @submit.prevent="handleSubmit" class="space-y-4">
      <div>
        <label class="label" for="email">Email</label>
        <input
          id="email"
          v-model="email"
          type="email"
          class="input"
          placeholder="vous@exemple.com"
          required
          autocomplete="email"
        />
      </div>
      <div>
        <label class="label" for="password">Mot de passe</label>
        <input
          id="password"
          v-model="password"
          type="password"
          class="input"
          placeholder="••••••••"
          required
          autocomplete="current-password"
        />
      </div>
      <button type="submit" class="btn-primary w-full" :disabled="submitting">
        {{ submitting ? 'Connexion...' : 'Se connecter' }}
      </button>
    </form>

    <p class="mt-4 text-center text-sm text-gray-500 dark:text-gray-400">
      Pas de compte ?
      <NuxtLink to="/register" class="text-primary-600 dark:text-primary-400 hover:underline">Créer un compte</NuxtLink>
    </p>
  </div>
</template>
