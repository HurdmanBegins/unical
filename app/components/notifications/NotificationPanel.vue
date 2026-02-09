<script setup lang="ts">
const emit = defineEmits<{
  close: []
}>()

const { permission, requestPermission } = useNotifications()
const remindMinutes = ref(15)
const enabled = ref(true)
const loading = ref(true)
const saving = ref(false)

onMounted(async () => {
  try {
    const data = await $fetch('/api/notifications/history')
    const globalSetting = data.settings.find((s: any) => !s.calendarId)
    if (globalSetting) {
      remindMinutes.value = globalSetting.remindMinutes
      enabled.value = globalSetting.enabled
    }
  } catch { /* ignore */ }
  loading.value = false
})

async function save() {
  saving.value = true
  try {
    await $fetch('/api/notifications/settings', {
      method: 'PATCH',
      body: { remindMinutes: remindMinutes.value, enabled: enabled.value },
    })
    emit('close')
  } catch (err) {
    console.error('Failed to save notification settings:', err)
  } finally {
    saving.value = false
  }
}

const reminderOptions = [5, 10, 15, 30, 60, 120]

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') emit('close')
}
onMounted(() => document.addEventListener('keydown', onKeydown))
onUnmounted(() => document.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div class="absolute right-0 top-full mt-2 w-72 card p-4 shadow-lg z-50">
    <div class="flex items-center justify-between mb-3">
      <h3 class="font-semibold text-sm">Notifications</h3>
      <button @click="emit('close')" class="text-gray-400 hover:text-gray-600">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>

    <div v-if="loading" class="text-sm text-gray-400">Chargement...</div>

    <template v-else>
      <div v-if="permission !== 'granted'" class="text-sm text-gray-600 dark:text-gray-300 mb-3">
        <p v-if="permission === 'denied'" class="text-red-600 dark:text-red-400">
          Les notifications sont bloquées. Activez-les dans les paramètres de votre navigateur.
        </p>
        <button v-else @click="requestPermission" class="btn-primary btn-sm w-full">
          Activer les notifications push
        </button>
      </div>

      <div class="space-y-3">
        <div class="flex items-center justify-between">
          <span class="text-sm">Activées</span>
          <button
            @click="enabled = !enabled"
            class="w-10 h-6 rounded-full transition-colors relative"
            :class="enabled ? 'bg-primary-600' : 'bg-gray-300 dark:bg-gray-600'"
          >
            <span
              class="absolute top-1 w-4 h-4 bg-white rounded-full transition-transform shadow-sm"
              :class="enabled ? 'left-5' : 'left-1'"
            />
          </button>
        </div>

        <div>
          <label class="text-sm text-gray-600 dark:text-gray-300">Rappel avant l'événement</label>
          <select v-model="remindMinutes" class="input mt-1">
            <option v-for="opt in reminderOptions" :key="opt" :value="opt">
              {{ opt < 60 ? `${opt} minutes` : `${opt / 60} heure${opt > 60 ? 's' : ''}` }}
            </option>
          </select>
        </div>

        <button @click="save" class="btn-primary btn-sm w-full" :disabled="saving">
          {{ saving ? 'Enregistrement...' : 'Enregistrer' }}
        </button>
      </div>
    </template>
  </div>
</template>
