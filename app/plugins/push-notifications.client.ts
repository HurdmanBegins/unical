export default defineNuxtPlugin(() => {
  const { init } = useNotifications()
  init()
})
