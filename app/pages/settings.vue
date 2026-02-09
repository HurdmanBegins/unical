<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const { triggerSync } = useCalendars()
const syncing = ref(false)
const syncResult = ref<{ ok: boolean; synced: number; errors: string[] } | null>(null)

const route = useRoute()
const successProvider = computed(() => route.query.success as string | undefined)

async function handleSync() {
  syncing.value = true
  syncResult.value = null
  try {
    syncResult.value = await triggerSync()
  } catch (err: any) {
    syncResult.value = { ok: false, synced: 0, errors: [err.data?.statusMessage || 'Erreur de synchronisation'] }
  } finally {
    syncing.value = false
  }
}
</script>

<template>
  <div class="max-w-2xl mx-auto p-4 sm:p-6 space-y-6">
    <div class="flex items-center justify-between">
      <h1 class="text-2xl font-bold">Paramètres</h1>
      <NuxtLink to="/calendar" class="btn-secondary btn-sm">
        Retour au calendrier
      </NuxtLink>
    </div>

    <!-- Success notification from OAuth callback -->
    <div v-if="successProvider" class="p-3 bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 rounded-lg text-sm text-green-700 dark:text-green-300">
      Compte {{ successProvider === 'google' ? 'Google' : 'Microsoft' }} connecté avec succès !
    </div>

    <!-- Sync button -->
    <div class="card p-4">
      <div class="flex items-center justify-between">
        <div>
          <h3 class="font-semibold">Synchronisation</h3>
          <p class="text-sm text-gray-500 dark:text-gray-400">Forcer la synchronisation de tous les comptes</p>
        </div>
        <button @click="handleSync" class="btn-primary btn-sm" :disabled="syncing">
          {{ syncing ? 'Sync...' : 'Synchroniser' }}
        </button>
      </div>
      <div v-if="syncResult" class="mt-3 text-sm">
        <div v-if="syncResult.ok" class="text-green-600 dark:text-green-400">
          {{ syncResult.synced }} compte(s) synchronisé(s)
        </div>
        <div v-for="err in syncResult.errors" :key="err" class="text-red-600 dark:text-red-400">
          {{ err }}
        </div>
      </div>
    </div>

    <!-- Account list -->
    <div class="card p-4">
      <AccountList />
    </div>

    <!-- Add account form -->
    <div class="card p-4">
      <AccountForm @added="handleSync" />
    </div>
  </div>
</template>
