import { runPeriodicSync, checkAndSendNotifications } from '../tasks/sync-cron'

export default defineNitroPlugin(() => {
  // Sync calendars every 15 minutes
  const syncInterval = setInterval(async () => {
    try {
      await runPeriodicSync()
    } catch (err: any) {
      console.error('Periodic sync error:', err.message)
    }
  }, 15 * 60 * 1000)

  // Check notifications every minute
  const notifInterval = setInterval(async () => {
    try {
      await checkAndSendNotifications()
    } catch (err: any) {
      console.error('Notification check error:', err.message)
    }
  }, 60 * 1000)

  // Cleanup on shutdown
  const cleanup = () => {
    clearInterval(syncInterval)
    clearInterval(notifInterval)
  }

  process.on('SIGTERM', cleanup)
  process.on('SIGINT', cleanup)
})
