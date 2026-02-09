<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

// Redirect handled by middleware - if user is logged in, they go to /calendar
// If not logged in, middleware sends them to /login
// This is a fallback redirect
if (import.meta.client) {
  navigateTo('/calendar', { replace: true })
}
</script>

<template>
  <div class="flex items-center justify-center min-h-screen">
    <p class="text-gray-400">Redirection...</p>
  </div>
</template>
