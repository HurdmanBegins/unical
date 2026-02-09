<script setup lang="ts">
const { accounts, allCalendars, loading, updateCalendar, fetchAccounts } = useCalendars()

onMounted(() => {
  if (accounts.value.length === 0) {
    fetchAccounts()
  }
})

async function toggleCalendar(id: number, currentlyVisible: boolean) {
  await updateCalendar(id, { visible: !currentlyVisible })
}

async function changeColor(id: number, event: Event) {
  const color = (event.target as HTMLInputElement).value
  await updateCalendar(id, { color })
}

const providerIcon: Record<string, string> = {
  caldav: 'CalDAV',
  google: 'Google',
  microsoft: 'Outlook',
}
</script>

<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between">
      <h2 class="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Calendriers</h2>
      <NuxtLink to="/settings" class="text-primary-600 dark:text-primary-400 hover:underline text-xs">
        Gérer
      </NuxtLink>
    </div>

    <div v-if="loading" class="text-xs text-gray-400">Chargement...</div>

    <div v-else-if="accounts.length === 0" class="text-xs text-gray-500 dark:text-gray-400">
      <NuxtLink to="/settings" class="text-primary-600 dark:text-primary-400 hover:underline">
        Ajouter un compte
      </NuxtLink>
    </div>

    <template v-else>
      <div v-for="account in accounts" :key="account.id" class="space-y-1">
        <div class="text-xs font-medium text-gray-500 dark:text-gray-400 truncate" :title="account.label">
          {{ providerIcon[account.provider] }} {{ account.label }}
        </div>

        <div
          v-for="cal in account.calendars"
          :key="cal.id"
          class="flex items-center gap-2 py-1 px-1 rounded hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors group"
        >
          <button
            @click="toggleCalendar(cal.id, cal.visible)"
            class="w-3.5 h-3.5 rounded flex-shrink-0 border-2 transition-colors"
            :style="{
              backgroundColor: cal.visible ? cal.color : 'transparent',
              borderColor: cal.color,
            }"
          >
            <svg v-if="cal.visible" class="w-full h-full text-white" viewBox="0 0 16 16" fill="none">
              <path d="M3 8l3 3 7-7" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </button>

          <span class="text-sm flex-1 truncate" :class="{ 'text-gray-400 dark:text-gray-600': !cal.visible }">
            {{ cal.name }}
          </span>

          <svg v-if="cal.readOnly" class="w-3 h-3 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" title="Lecture seule">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>

          <input
            type="color"
            :value="cal.color"
            @change="changeColor(cal.id, $event)"
            class="w-4 h-4 rounded cursor-pointer border-0 p-0 bg-transparent opacity-0 group-hover:opacity-100 transition-opacity"
            title="Couleur"
          />
        </div>
      </div>
    </template>
  </div>
</template>
