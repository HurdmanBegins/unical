<script setup lang="ts">
import FullCalendar from '@fullcalendar/vue3'
import dayGridPlugin from '@fullcalendar/daygrid'
import timeGridPlugin from '@fullcalendar/timegrid'
import interactionPlugin from '@fullcalendar/interaction'
import frLocale from '@fullcalendar/core/locales/fr'

const emit = defineEmits<{
  eventClick: [event: any]
  datesChange: [start: string, end: string]
  viewChange: [view: string]
  dateSelect: [start: string, end: string, allDay: boolean]
  eventDrop: [eventId: string, start: string, end: string, allDay: boolean]
  eventResize: [eventId: string, start: string, end: string, allDay: boolean]
}>()

const props = defineProps<{
  events: any[]
}>()

const calendarRef = ref()
const currentView = ref('dayGridMonth')
const currentTitle = ref('')

const calendarOptions = computed(() => ({
  plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin],
  initialView: 'dayGridMonth',
  locale: frLocale,
  headerToolbar: false,
  height: 'auto',
  selectable: true,
  editable: true,
  eventDurationEditable: true,
  events: props.events.map((ev) => ({
    id: String(ev.id),
    title: ev.title,
    start: ev.start,
    end: ev.end,
    allDay: ev.allDay,
    backgroundColor: ev.color,
    borderColor: ev.color,
    editable: !ev.readOnly,
    classNames: ev.readOnly ? ['fc-event-readonly'] : [],
    extendedProps: {
      description: ev.description,
      location: ev.location,
      calendarName: ev.calendarName,
      calendarId: ev.calendarId,
      readOnly: ev.readOnly,
    },
  })),
  eventClick: (info: any) => {
    emit('eventClick', {
      id: info.event.id,
      title: info.event.title,
      start: info.event.start,
      end: info.event.end,
      allDay: info.event.allDay,
      color: info.event.backgroundColor,
      ...info.event.extendedProps,
    })
  },
  select: (info: any) => {
    emit('dateSelect', info.startStr, info.endStr, info.allDay)
    getApi()?.unselect()
  },
  eventDrop: (info: any) => {
    emit('eventDrop',
      info.event.id,
      info.event.startStr,
      info.event.endStr || info.event.startStr,
      info.event.allDay
    )
  },
  eventResize: (info: any) => {
    emit('eventResize',
      info.event.id,
      info.event.startStr,
      info.event.endStr || info.event.startStr,
      info.event.allDay
    )
  },
  datesSet: (info: any) => {
    currentTitle.value = info.view.title
    currentView.value = info.view.type
    emit('datesChange', info.startStr, info.endStr)
    emit('viewChange', info.view.type)
  },
  dayMaxEvents: 3,
  eventTimeFormat: {
    hour: '2-digit' as const,
    minute: '2-digit' as const,
    hour12: false,
  },
  nowIndicator: true,
}))

function getApi() {
  return calendarRef.value?.getApi()
}

function prev() { getApi()?.prev() }
function next() { getApi()?.next() }
function today() { getApi()?.today() }
function changeView(view: string) { getApi()?.changeView(view) }

defineExpose({ prev, next, today, changeView, currentTitle, currentView })
</script>

<template>
  <FullCalendar ref="calendarRef" :options="calendarOptions" />
</template>

<style>
/* FullCalendar overrides for dark mode and clean look */
.fc {
  --fc-border-color: theme('colors.gray.200');
  --fc-today-bg-color: theme('colors.primary.50');
  --fc-neutral-bg-color: theme('colors.white');
  --fc-page-bg-color: transparent;
  --fc-event-border-color: transparent;
  font-family: inherit;
}

.dark .fc {
  --fc-border-color: theme('colors.gray.700');
  --fc-today-bg-color: rgba(59, 130, 246, 0.1);
  --fc-neutral-bg-color: theme('colors.gray.900');
  --fc-neutral-text-color: theme('colors.gray.300');
  color: theme('colors.gray.200');
}

.fc .fc-daygrid-day-number,
.fc .fc-col-header-cell-cushion {
  color: inherit;
  text-decoration: none;
}

.fc .fc-event {
  cursor: pointer;
  border-radius: 4px;
  font-size: 0.8rem;
  padding: 1px 4px;
}

.fc .fc-event.fc-event-readonly {
  opacity: 0.7;
  border-style: dashed !important;
  cursor: default;
}

.fc .fc-daygrid-more-link {
  color: theme('colors.primary.600');
  font-size: 0.75rem;
}

.dark .fc .fc-daygrid-more-link {
  color: theme('colors.primary.400');
}

.fc .fc-timegrid-slot {
  height: 3rem;
}

.fc-direction-ltr .fc-timegrid-col-events {
  margin: 0 2px;
}

/* Selection highlight */
.fc .fc-highlight {
  background: rgba(59, 130, 246, 0.15);
}
</style>
