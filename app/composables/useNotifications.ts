export function useNotifications() {
  const permission = ref<NotificationPermission>('default')
  const subscribed = ref(false)

  async function init() {
    if (typeof window === 'undefined' || !('Notification' in window)) return
    permission.value = Notification.permission
  }

  async function requestPermission() {
    if (typeof window === 'undefined' || !('Notification' in window)) return false

    const result = await Notification.requestPermission()
    permission.value = result

    if (result === 'granted') {
      await registerPush()
      return true
    }
    return false
  }

  async function registerPush() {
    if (!('serviceWorker' in navigator)) return

    try {
      const registration = await navigator.serviceWorker.register('/sw.js')
      await navigator.serviceWorker.ready

      const config = useRuntimeConfig()
      const vapidKey = config.public.vapidPublicKey
      if (!vapidKey) return

      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey),
      })

      await $fetch('/api/notifications/subscribe', {
        method: 'POST',
        body: {
          endpoint: subscription.endpoint,
          keys: JSON.stringify({
            p256dh: arrayBufferToBase64(subscription.getKey('p256dh')!),
            auth: arrayBufferToBase64(subscription.getKey('auth')!),
          }),
        },
      })

      subscribed.value = true
    } catch (err) {
      console.error('Push registration failed:', err)
    }
  }

  return {
    permission,
    subscribed,
    init,
    requestPermission,
  }
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(base64)
  const arr = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) {
    arr[i] = raw.charCodeAt(i)
  }
  return arr
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary)
}
