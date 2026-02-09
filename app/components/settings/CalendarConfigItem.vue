<script setup lang="ts">
const props = defineProps<{
  calendar: {
    id: number
    name: string
    color: string
    visible: boolean
    readOnly: boolean
  }
}>()

const { updateCalendar } = useCalendars()

async function toggleVisible() {
  await updateCalendar(props.calendar.id, { visible: !props.calendar.visible })
}

async function toggleReadOnly() {
  await updateCalendar(props.calendar.id, { readOnly: !props.calendar.readOnly })
}

async function changeColor(event: Event) {
  const color = (event.target as HTMLInputElement).value
  await updateCalendar(props.calendar.id, { color })
}
</script>

<template>
  <div class="flex items-center gap-2 py-1 px-2 rounded hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
    <button
      @click="toggleVisible"
      class="w-4 h-4 rounded border-2 flex-shrink-0 transition-colors"
      :style="{
        backgroundColor: calendar.visible ? calendar.color : 'transparent',
        borderColor: calendar.color,
      }"
      :title="calendar.visible ? 'Masquer' : 'Afficher'"
    >
      <svg v-if="calendar.visible" class="w-full h-full text-white" viewBox="0 0 16 16" fill="none">
        <path d="M3 8l3 3 7-7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    </button>

    <span class="text-sm flex-1 truncate" :class="{ 'text-gray-400 dark:text-gray-600': !calendar.visible }">
      {{ calendar.name }}
    </span>

    <!-- Read-only toggle -->
    <button
      @click="toggleReadOnly"
      class="w-5 h-5 flex items-center justify-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 flex-shrink-0"
      :title="calendar.readOnly ? 'Passer en lecture-écriture' : 'Passer en lecture seule'"
    >
      <svg v-if="calendar.readOnly" class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
      </svg>
      <svg v-else class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
      </svg>
    </button>

    <input
      type="color"
      :value="calendar.color"
      @change="changeColor"
      class="w-5 h-5 rounded cursor-pointer border-0 p-0 bg-transparent"
      title="Changer la couleur"
    />
  </div>
</template>
