<script setup lang="ts">
definePageMeta({ layout: 'auth', middleware: 'auth' })

const { register } = useAuth()
const displayName = ref('')
const email = ref('')
const password = ref('')
const confirmPassword = ref('')
const error = ref('')
const submitting = ref(false)

async function handleSubmit() {
  error.value = ''

  if (password.value !== confirmPassword.value) {
    error.value = 'Les mots de passe ne correspondent pas'
    return
  }

  submitting.value = true
  try {
    await register(email.value, password.value, displayName.value)
  } catch (err: any) {
    error.value = err.data?.statusMessage || 'Erreur lors de l\'inscription'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div>
    <h2 class="text-xl font-semibold mb-6 text-center">Créer un compte</h2>

    <div v-if="error" class="mb-4 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-700 dark:text-red-300">
      {{ error }}
    </div>

    <form @submit.prevent="handleSubmit" class="space-y-4">
      <div>
        <label class="label" for="displayName">Nom</label>
        <input
          id="displayName"
          v-model="displayName"
          type="text"
          class="input"
          placeholder="Votre nom"
          required
        />
      </div>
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
          placeholder="Min. 8 caractères"
          required
          minlength="8"
          autocomplete="new-password"
        />
      </div>
      <div>
        <label class="label" for="confirmPassword">Confirmer le mot de passe</label>
        <input
          id="confirmPassword"
          v-model="confirmPassword"
          type="password"
          class="input"
          placeholder="••••••••"
          required
          autocomplete="new-password"
        />
      </div>
      <button type="submit" class="btn-primary w-full" :disabled="submitting">
        {{ submitting ? 'Création...' : 'Créer mon compte' }}
      </button>
    </form>

    <p class="mt-4 text-center text-sm text-gray-500 dark:text-gray-400">
      Déjà un compte ?
      <NuxtLink to="/login" class="text-primary-600 dark:text-primary-400 hover:underline">Se connecter</NuxtLink>
    </p>
  </div>
</template>
