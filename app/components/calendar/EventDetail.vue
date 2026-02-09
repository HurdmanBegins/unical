<script setup lang="ts">
const props = defineProps<{
  event: {
    id?: number | string
    title: string
    start: Date | string | null
    end: Date | string | null
    allDay: boolean
    description?: string
    location?: string
    calendarName?: string
    calendarId?: number
    color?: string
    readOnly?: boolean
  } | null
}>()

const emit = defineEmits<{
  close: []
  edit: [event: any]
  delete: [eventId: number]
}>()

function formatDate(d: Date | string | null): string {
  if (!d) return ''
  const date = d instanceof Date ? d : new Date(d)
  return date.toLocaleDateString('fr-FR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

function formatTime(d: Date | string | null): string {
  if (!d) return ''
  const date = d instanceof Date ? d : new Date(d)
  return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') emit('close')
}
onMounted(() => document.addEventListener('keydown', onKeydown))
onUnmounted(() => document.removeEventListener('keydown', onKeydown))
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="event" class="fixed inset-0 z-50 flex items-center justify-center p-4" @click.self="emit('close')">
        <div class="fixed inset-0 bg-black/40" @click="emit('close')" />

        <div class="relative bg-white dark:bg-gray-900 rounded-xl shadow-xl max-w-md w-full p-5 z-10">
          <!-- Header -->
          <div class="flex items-start justify-between mb-4">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-3 h-3 rounded-full flex-shrink-0" :style="{ backgroundColor: event.color || '#3b82f6' }" />
              <h3 class="text-lg font-semibold truncate">{{ event.title }}</h3>
              <span v-if="event.readOnly" class="text-xs bg-gray-100 dark:bg-gray-800 text-gray-500 px-1.5 py-0.5 rounded flex-shrink-0">
                Lecture seule
              </span>
            </div>
            <div class="flex items-center gap-1 flex-shrink-0 ml-2">
              <!-- Edit & Delete buttons (hidden for read-only) -->
              <template v-if="!event.readOnly && event.id">
                <button @click="emit('edit', event)" class="p-1.5 text-gray-400 hover:text-primary-600 dark:hover:text-primary-400 rounded" title="Modifier">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                </button>
                <button @click="emit('delete', Number(event.id))" class="p-1.5 text-gray-400 hover:text-red-500 rounded" title="Supprimer">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </template>
              <button @click="emit('close')" class="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          <!-- Date/Time -->
          <div class="space-y-2 text-sm text-gray-600 dark:text-gray-300">
            <div class="flex items-center gap-2">
              <svg class="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span>
                {{ formatDate(event.start) }}
                <template v-if="!event.allDay">
                  &middot; {{ formatTime(event.start) }}
                  <template v-if="event.end"> - {{ formatTime(event.end) }}</template>
                </template>
                <span v-if="event.allDay" class="text-xs text-gray-400 ml-1">Toute la journée</span>
              </span>
            </div>

            <div v-if="event.location" class="flex items-center gap-2">
              <svg class="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <span>{{ event.location }}</span>
            </div>

            <div v-if="event.calendarName" class="flex items-center gap-2">
              <svg class="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
              <span class="text-xs text-gray-400">{{ event.calendarName }}</span>
            </div>

            <div v-if="event.description" class="mt-3 pt-3 border-t border-gray-100 dark:border-gray-800">
              <p class="text-sm whitespace-pre-wrap">{{ event.description }}</p>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-enter-active, .modal-leave-active {
  transition: opacity 0.15s ease;
}
.modal-enter-from, .modal-leave-to {
  opacity: 0;
}
</style>
