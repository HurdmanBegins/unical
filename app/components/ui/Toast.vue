<script setup lang="ts">
const props = defineProps<{
  message: string
  type?: 'success' | 'error' | 'info'
}>()

const emit = defineEmits<{ close: [] }>()

const bgClass = computed(() => {
  switch (props.type) {
    case 'success': return 'bg-green-600'
    case 'error': return 'bg-red-600'
    default: return 'bg-gray-800 dark:bg-gray-700'
  }
})

onMounted(() => {
  setTimeout(() => emit('close'), 4000)
})
</script>

<template>
  <div
    class="fixed bottom-4 right-4 z-[100] max-w-sm px-4 py-3 rounded-lg shadow-lg text-white text-sm flex items-center gap-3 animate-slide-up"
    :class="bgClass"
  >
    <span class="flex-1">{{ message }}</span>
    <button @click="emit('close')" class="text-white/70 hover:text-white">
      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
      </svg>
    </button>
  </div>
</template>

<style scoped>
@keyframes slide-up {
  from { transform: translateY(100%); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}
.animate-slide-up {
  animation: slide-up 0.2s ease-out;
}
</style>
