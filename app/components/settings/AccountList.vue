<script setup lang="ts">
const { accounts, loading, deleteAccount, fetchAccounts } = useCalendars()

const deleting = ref<number | null>(null)

async function handleDelete(id: number) {
  if (!confirm('Supprimer ce compte et tous ses calendriers ?')) return
  deleting.value = id
  try {
    await deleteAccount(id)
  } finally {
    deleting.value = null
  }
}

const providerLabel: Record<string, string> = {
  caldav: 'CalDAV',
  google: 'Google',
  microsoft: 'Outlook',
}

const providerIcon: Record<string, string> = {
  caldav: '📅',
  google: '🔵',
  microsoft: '🟦',
}

onMounted(() => {
  if (accounts.value.length === 0) {
    fetchAccounts()
  }
})
</script>

<template>
  <div>
    <h3 class="text-lg font-semibold mb-3">Comptes configurés</h3>

    <div v-if="loading" class="text-sm text-gray-500 dark:text-gray-400">Chargement...</div>

    <div v-else-if="accounts.length === 0" class="text-sm text-gray-500 dark:text-gray-400 p-4 text-center border border-dashed border-gray-300 dark:border-gray-700 rounded-lg">
      Aucun compte configuré. Ajoutez-en un ci-dessous.
    </div>

    <div v-else class="space-y-3">
      <div
        v-for="account in accounts"
        :key="account.id"
        class="border border-gray-200 dark:border-gray-700 rounded-lg p-4"
      >
        <div class="flex items-center justify-between mb-2">
          <div class="flex items-center gap-2">
            <span class="text-lg">{{ providerIcon[account.provider] || '📅' }}</span>
            <div>
              <div class="font-medium text-sm">{{ account.label }}</div>
              <div class="text-xs text-gray-500 dark:text-gray-400">{{ providerLabel[account.provider] }}</div>
            </div>
          </div>
          <button
            @click="handleDelete(account.id)"
            class="btn-danger btn-sm"
            :disabled="deleting === account.id"
          >
            {{ deleting === account.id ? '...' : 'Supprimer' }}
          </button>
        </div>

        <!-- Calendar list under this account -->
        <div v-if="account.calendars.length > 0" class="mt-3 space-y-1">
          <CalendarConfigItem
            v-for="cal in account.calendars"
            :key="cal.id"
            :calendar="cal"
          />
        </div>
        <div v-else class="text-xs text-gray-400 mt-2">Aucun calendrier trouvé</div>
      </div>
    </div>
  </div>
</template>
