<script setup lang="ts">
const props = defineProps<{
  mode: 'create' | 'edit'
  event?: {
    id?: number
    title?: string
    start?: string | Date | null
    end?: string | Date | null
    allDay?: boolean
    description?: string
    location?: string
    calendarId?: number
    calendarName?: string
  } | null
  calendars: Array<{ id: number; name: string; color: string; provider: string }>
  defaultCalendarId?: number | null
  defaultStart?: string | null
  defaultEnd?: string | null
  defaultAllDay?: boolean
  saving?: boolean
}>()

const emit = defineEmits<{
  save: [data: any]
  close: []
}>()

const title = ref('')
const calendarId = ref<number | null>(null)
const startDate = ref('')
const startTime = ref('')
const endDate = ref('')
const endTime = ref('')
const allDay = ref(false)
const description = ref('')
const location = ref('')

function toDateStr(d: string | Date | null | undefined): string {
  if (!d) return ''
  const dt = typeof d === 'string' ? new Date(d) : d
  if (isNaN(dt.getTime())) return typeof d === 'string' ? d.slice(0, 10) : ''
  // Use local date parts to avoid UTC day shift
  const y = dt.getFullYear()
  const m = String(dt.getMonth() + 1).padStart(2, '0')
  const day = String(dt.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function toTimeStr(d: string | Date | null | undefined): string {
  if (!d) return '09:00'
  const dt = typeof d === 'string' ? new Date(d) : d
  if (isNaN(dt.getTime())) return '09:00'
  return dt.toTimeString().slice(0, 5)
}

// Initialize form
onMounted(() => {
  if (props.mode === 'edit' && props.event) {
    title.value = props.event.title || ''
    calendarId.value = props.event.calendarId || null
    allDay.value = props.event.allDay || false
    description.value = props.event.description || ''
    location.value = props.event.location || ''
    startDate.value = toDateStr(props.event.start)
    startTime.value = toTimeStr(props.event.start)
    endDate.value = toDateStr(props.event.end)
    endTime.value = toTimeStr(props.event.end)
  } else {
    calendarId.value = props.defaultCalendarId || props.calendars[0]?.id || null
    allDay.value = props.defaultAllDay || false
    startDate.value = toDateStr(props.defaultStart)
    startTime.value = toTimeStr(props.defaultStart)
    endDate.value = toDateStr(props.defaultEnd)
    endTime.value = toTimeStr(props.defaultEnd)
    if (!endDate.value) endDate.value = startDate.value
  }
})

function buildISO(date: string, time: string, isAllDay: boolean): string {
  if (isAllDay) return date
  return `${date}T${time}:00`
}

function handleSubmit() {
  const data: any = {
    title: title.value || '(Sans titre)',
    startAt: buildISO(startDate.value, startTime.value, allDay.value),
    endAt: buildISO(endDate.value, endTime.value, allDay.value),
    allDay: allDay.value,
    description: description.value || undefined,
    location: location.value || undefined,
  }
  if (props.mode === 'create') {
    data.calendarId = calendarId.value
  } else if (props.event?.id) {
    data.id = props.event.id
  }
  emit('save', data)
}

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') emit('close')
}

onMounted(() => window.addEventListener('keydown', handleKeydown))
onUnmounted(() => window.removeEventListener('keydown', handleKeydown))
</script>

<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div class="absolute inset-0 bg-black/50" @click="emit('close')" />
      <div class="relative bg-white dark:bg-gray-900 rounded-xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div class="p-5">
          <!-- Header -->
          <div class="flex items-center justify-between mb-4">
            <h2 class="text-lg font-semibold">
              {{ mode === 'create' ? 'Nouvel événement' : 'Modifier l\'événement' }}
            </h2>
            <button @click="emit('close')" class="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <form @submit.prevent="handleSubmit" class="space-y-3">
            <!-- Title -->
            <div>
              <label class="label" for="ev-title">Titre</label>
              <input id="ev-title" v-model="title" type="text" class="input" placeholder="Réunion, RDV..." autofocus />
            </div>

            <!-- Calendar picker (create mode only) -->
            <div v-if="mode === 'create'">
              <label class="label" for="ev-cal">Calendrier</label>
              <select id="ev-cal" v-model="calendarId" class="input">
                <option v-for="cal in calendars" :key="cal.id" :value="cal.id">
                  {{ cal.name }}
                </option>
              </select>
            </div>
            <div v-else-if="event?.calendarName" class="text-sm text-gray-500 dark:text-gray-400">
              Calendrier : {{ event.calendarName }}
            </div>

            <!-- All day toggle -->
            <label class="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" v-model="allDay" class="rounded border-gray-300 dark:border-gray-600 text-primary-600 focus:ring-primary-500" />
              <span class="text-sm">Journée entière</span>
            </label>

            <!-- Dates -->
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="label" for="ev-start-date">Début</label>
                <input id="ev-start-date" v-model="startDate" type="date" class="input" required />
              </div>
              <div v-if="!allDay">
                <label class="label" for="ev-start-time">Heure début</label>
                <input id="ev-start-time" v-model="startTime" type="time" class="input" />
              </div>
              <div>
                <label class="label" for="ev-end-date">Fin</label>
                <input id="ev-end-date" v-model="endDate" type="date" class="input" required />
              </div>
              <div v-if="!allDay">
                <label class="label" for="ev-end-time">Heure fin</label>
                <input id="ev-end-time" v-model="endTime" type="time" class="input" />
              </div>
            </div>

            <!-- Location -->
            <div>
              <label class="label" for="ev-loc">Lieu</label>
              <input id="ev-loc" v-model="location" type="text" class="input" placeholder="Salle de réunion..." />
            </div>

            <!-- Description -->
            <div>
              <label class="label" for="ev-desc">Description</label>
              <textarea id="ev-desc" v-model="description" class="input" rows="3" placeholder="Notes..." />
            </div>

            <!-- Actions -->
            <div class="flex gap-3 pt-2">
              <button type="button" @click="emit('close')" class="btn-secondary flex-1">
                Annuler
              </button>
              <button type="submit" class="btn-primary flex-1" :disabled="saving || !startDate || !endDate">
                {{ saving ? 'Enregistrement...' : (mode === 'create' ? 'Créer' : 'Enregistrer') }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </Teleport>
</template>
