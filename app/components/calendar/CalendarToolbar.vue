<script setup lang="ts">
const props = defineProps<{
  title: string
  currentView: string
}>()

const emit = defineEmits<{
  prev: []
  next: []
  today: []
  viewChange: [view: string]
}>()

const views = [
  { key: 'dayGridMonth', label: 'Mois' },
  { key: 'timeGridWeek', label: 'Semaine' },
  { key: 'timeGridDay', label: 'Jour' },
]
</script>

<template>
  <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
    <!-- Navigation -->
    <div class="flex items-center gap-2">
      <button @click="emit('prev')" class="btn-secondary btn-sm" aria-label="Précédent">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
        </svg>
      </button>
      <button @click="emit('today')" class="btn-secondary btn-sm">Aujourd'hui</button>
      <button @click="emit('next')" class="btn-secondary btn-sm" aria-label="Suivant">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
        </svg>
      </button>
      <h2 class="text-lg font-semibold ml-2 capitalize">{{ title }}</h2>
    </div>

    <!-- View switcher -->
    <div class="flex rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700">
      <button
        v-for="view in views"
        :key="view.key"
        @click="emit('viewChange', view.key)"
        class="px-3 py-1.5 text-xs font-medium transition-colors"
        :class="currentView === view.key
          ? 'bg-primary-600 text-white'
          : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'"
      >
        {{ view.label }}
      </button>
    </div>
  </div>
</template>
