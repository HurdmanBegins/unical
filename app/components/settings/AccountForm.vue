<script setup lang="ts">
const emit = defineEmits<{
  added: []
}>()

const provider = ref<'caldav' | 'google' | 'microsoft'>('caldav')
const label = ref('')
const serverUrl = ref('')
const username = ref('')
const password = ref('')
const error = ref('')
const submitting = ref(false)

const { addCalDAVAccount } = useCalendars()

async function handleSubmit() {
  error.value = ''
  submitting.value = true

  try {
    if (provider.value === 'caldav') {
      await addCalDAVAccount({
        label: label.value,
        serverUrl: serverUrl.value,
        username: username.value,
        password: password.value,
      })
      // Reset form
      label.value = ''
      serverUrl.value = ''
      username.value = ''
      password.value = ''
      emit('added')
    }
  } catch (err: any) {
    error.value = err.data?.statusMessage || 'Erreur lors de l\'ajout du compte'
  } finally {
    submitting.value = false
  }
}

function connectOAuth(type: 'google' | 'microsoft') {
  window.location.href = `/api/oauth/${type}/authorize`
}
</script>

<template>
  <div class="space-y-4">
    <h3 class="text-lg font-semibold">Ajouter un compte</h3>

    <div v-if="error" class="p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-700 dark:text-red-300">
      {{ error }}
    </div>

    <!-- OAuth buttons -->
    <div class="flex flex-col sm:flex-row gap-3">
      <button @click="connectOAuth('google')" class="btn-secondary flex-1 gap-2">
        <svg class="w-5 h-5" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
        Connecter Google
      </button>
      <button @click="connectOAuth('microsoft')" class="btn-secondary flex-1 gap-2">
        <svg class="w-5 h-5" viewBox="0 0 24 24"><path fill="#F25022" d="M1 1h10v10H1z"/><path fill="#00A4EF" d="M1 13h10v10H1z"/><path fill="#7FBA00" d="M13 1h10v10H13z"/><path fill="#FFB900" d="M13 13h10v10H13z"/></svg>
        Connecter Outlook
      </button>
    </div>

    <div class="relative my-4">
      <div class="absolute inset-0 flex items-center">
        <div class="w-full border-t border-gray-200 dark:border-gray-700"></div>
      </div>
      <div class="relative flex justify-center text-sm">
        <span class="px-2 bg-white dark:bg-gray-900 text-gray-500">ou CalDAV (Mailcow, Nextcloud...)</span>
      </div>
    </div>

    <!-- CalDAV form -->
    <form @submit.prevent="handleSubmit" class="space-y-3">
      <div>
        <label class="label" for="acc-label">Nom du compte</label>
        <input id="acc-label" v-model="label" type="text" class="input" placeholder="Mailcow Pro" required />
      </div>
      <div>
        <label class="label" for="acc-url">URL du serveur CalDAV</label>
        <input id="acc-url" v-model="serverUrl" type="url" class="input" placeholder="https://mail.example.com/SOGo/dav/" required />
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label class="label" for="acc-user">Utilisateur</label>
          <input id="acc-user" v-model="username" type="text" class="input" required />
        </div>
        <div>
          <label class="label" for="acc-pass">Mot de passe</label>
          <input id="acc-pass" v-model="password" type="password" class="input" required />
        </div>
      </div>
      <button type="submit" class="btn-primary w-full" :disabled="submitting">
        {{ submitting ? 'Connexion en cours...' : 'Ajouter le compte CalDAV' }}
      </button>
    </form>
  </div>
</template>
