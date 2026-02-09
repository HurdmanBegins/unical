<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const { events, fetchEvents, createEvent, updateEvent, deleteEvent, saving } = useEvents()
const { visibleCalendarIds, writableCalendars } = useCalendars()

const calendarViewRef = ref()
const selectedEvent = ref<any>(null)
const currentTitle = ref('')
const currentView = ref('dayGridMonth')

// Event form state
const showEventForm = ref(false)
const eventFormMode = ref<'create' | 'edit'>('create')
const eventFormData = ref<any>(null)
const defaultCalendarId = ref<number | null>(null)
const defaultStart = ref<string | null>(null)
const defaultEnd = ref<string | null>(null)
const defaultAllDay = ref(false)

// Track current date range for re-fetching
const currentStart = ref('')
const currentEnd = ref('')

// Filter events based on visible calendars
const filteredEvents = computed(() => {
  if (visibleCalendarIds.value.size === 0 && events.value.length > 0) {
    return events.value
  }
  return events.value.filter((ev) => visibleCalendarIds.value.has(ev.calendarId))
})

function handleDatesChange(start: string, end: string) {
  currentStart.value = start
  currentEnd.value = end
  fetchEvents(start, end)
}

function handleViewChange(view: string) {
  currentView.value = view
}

function handleEventClick(event: any) {
  selectedEvent.value = event
}

// Create event from date selection
function handleDateSelect(start: string, end: string, allDay: boolean) {
  if (writableCalendars.value.length === 0) return
  eventFormMode.value = 'create'
  eventFormData.value = null
  defaultStart.value = start
  defaultEnd.value = end
  defaultAllDay.value = allDay
  defaultCalendarId.value = writableCalendars.value[0]?.id || null
  showEventForm.value = true
}

// Edit from detail modal
function handleEdit(event: any) {
  selectedEvent.value = null
  eventFormMode.value = 'edit'
  eventFormData.value = event
  showEventForm.value = true
}

// Delete from detail modal
async function handleDelete(eventId: number) {
  if (!confirm('Supprimer cet événement ?')) return
  try {
    await deleteEvent(eventId)
    selectedEvent.value = null
  } catch (err: any) {
    alert(err.data?.message || 'Erreur lors de la suppression')
  }
}

// Save from form modal
async function handleSaveEvent(data: any) {
  try {
    if (eventFormMode.value === 'create') {
      await createEvent(data)
    } else {
      await updateEvent(data.id, data)
    }
    showEventForm.value = false
    if (currentStart.value && currentEnd.value) {
      await fetchEvents(currentStart.value, currentEnd.value)
    }
  } catch (err: any) {
    alert(err.data?.message || 'Erreur lors de la sauvegarde')
  }
}

// Drag & drop
async function handleEventDrop(eventId: string, start: string, end: string, allDay: boolean) {
  const ev = events.value.find((e) => String(e.id) === eventId)
  if (!ev || ev.readOnly) return
  try {
    await updateEvent(Number(eventId), { startAt: start, endAt: end, allDay })
    if (currentStart.value && currentEnd.value) {
      await fetchEvents(currentStart.value, currentEnd.value)
    }
  } catch {
    if (currentStart.value && currentEnd.value) {
      await fetchEvents(currentStart.value, currentEnd.value)
    }
  }
}

async function handleEventResize(eventId: string, start: string, end: string, allDay: boolean) {
  const ev = events.value.find((e) => String(e.id) === eventId)
  if (!ev || ev.readOnly) return
  try {
    await updateEvent(Number(eventId), { startAt: start, endAt: end, allDay })
    if (currentStart.value && currentEnd.value) {
      await fetchEvents(currentStart.value, currentEnd.value)
    }
  } catch {
    if (currentStart.value && currentEnd.value) {
      await fetchEvents(currentStart.value, currentEnd.value)
    }
  }
}

// Toolbar handlers
function prev() { calendarViewRef.value?.prev() }
function next() { calendarViewRef.value?.next() }
function today() { calendarViewRef.value?.today() }
function changeView(view: string) { calendarViewRef.value?.changeView(view) }

watch(() => calendarViewRef.value?.currentTitle, (val) => {
  if (val) currentTitle.value = val
})
watch(() => calendarViewRef.value?.currentView, (val) => {
  if (val) currentView.value = val
})
</script>

<template>
  <div class="p-3 sm:p-4 lg:p-6">
    <CalendarToolbar
      :title="currentTitle"
      :current-view="currentView"
      @prev="prev"
      @next="next"
      @today="today"
      @view-change="changeView"
    />

    <ClientOnly>
      <CalendarView
        ref="calendarViewRef"
        :events="filteredEvents"
        @dates-change="handleDatesChange"
        @event-click="handleEventClick"
        @view-change="handleViewChange"
        @date-select="handleDateSelect"
        @event-drop="handleEventDrop"
        @event-resize="handleEventResize"
      />
      <template #fallback>
        <div class="h-96 flex items-center justify-center text-gray-400">
          Chargement du calendrier...
        </div>
      </template>
    </ClientOnly>

    <EventDetail
      :event="selectedEvent"
      @close="selectedEvent = null"
      @edit="handleEdit"
      @delete="handleDelete"
    />

    <EventFormModal
      v-if="showEventForm"
      :mode="eventFormMode"
      :event="eventFormData"
      :calendars="writableCalendars"
      :default-calendar-id="defaultCalendarId"
      :default-start="defaultStart"
      :default-end="defaultEnd"
      :default-all-day="defaultAllDay"
      :saving="saving"
      @save="handleSaveEvent"
      @close="showEventForm = false"
    />
  </div>
</template>
