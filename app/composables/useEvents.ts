interface CalendarEvent {
  id: number
  calendarId: number
  title: string
  start: string
  end: string
  allDay: boolean
  description?: string
  location?: string
  color: string
  calendarName: string
  readOnly: boolean
}

export function useEvents() {
  const events = ref<CalendarEvent[]>([])
  const loading = ref(false)
  const saving = ref(false)

  async function fetchEvents(start: string, end: string) {
    loading.value = true
    try {
      const data = await $fetch('/api/events', {
        params: { start, end },
      })
      events.value = data.events
    } catch (err) {
      console.error('Failed to fetch events:', err)
    } finally {
      loading.value = false
    }
  }

  async function createEvent(data: {
    calendarId: number
    title: string
    startAt: string
    endAt: string
    allDay: boolean
    description?: string
    location?: string
  }) {
    saving.value = true
    try {
      await $fetch('/api/events', { method: 'POST', body: data })
    } finally {
      saving.value = false
    }
  }

  async function updateEvent(id: number, data: {
    title?: string
    startAt?: string
    endAt?: string
    allDay?: boolean
    description?: string
    location?: string
  }) {
    saving.value = true
    try {
      await $fetch(`/api/events/${id}`, { method: 'PATCH', body: data })
    } finally {
      saving.value = false
    }
  }

  async function deleteEvent(id: number) {
    saving.value = true
    try {
      await $fetch(`/api/events/${id}`, { method: 'DELETE' })
      events.value = events.value.filter((e) => e.id !== id)
    } finally {
      saving.value = false
    }
  }

  return {
    events,
    loading,
    saving,
    fetchEvents,
    createEvent,
    updateEvent,
    deleteEvent,
  }
}
