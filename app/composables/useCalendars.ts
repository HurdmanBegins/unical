interface Account {
  id: number
  provider: 'caldav' | 'google' | 'microsoft'
  label: string
  createdAt: string
}

interface Calendar {
  id: number
  name: string
  color: string
  visible: boolean
  readOnly: boolean
  remoteId: string
}

interface AccountWithCalendars extends Account {
  calendars: Calendar[]
}

export function useCalendars() {
  const accounts = ref<AccountWithCalendars[]>([])
  const loading = ref(false)

  async function fetchAccounts() {
    loading.value = true
    try {
      const data = await $fetch('/api/accounts')
      const accs: AccountWithCalendars[] = []

      for (const acc of data.accounts) {
        const calData = await $fetch(`/api/accounts/${acc.id}/calendars`)
        accs.push({ ...acc, calendars: calData.calendars })
      }

      accounts.value = accs
    } catch (err) {
      console.error('Failed to fetch accounts:', err)
    } finally {
      loading.value = false
    }
  }

  async function addCalDAVAccount(data: {
    label: string
    serverUrl: string
    username: string
    password: string
  }) {
    await $fetch('/api/accounts', {
      method: 'POST',
      body: { provider: 'caldav', ...data },
    })
    await fetchAccounts()
  }

  async function deleteAccount(id: number) {
    await $fetch(`/api/accounts/${id}`, { method: 'DELETE' })
    await fetchAccounts()
  }

  async function updateCalendar(id: number, updates: { visible?: boolean; color?: string; readOnly?: boolean }) {
    await $fetch(`/api/calendars/${id}`, {
      method: 'PATCH',
      body: updates,
    })
    // Update local state
    for (const acc of accounts.value) {
      const cal = acc.calendars.find((c) => c.id === id)
      if (cal) {
        if (typeof updates.visible === 'boolean') cal.visible = updates.visible
        if (updates.color) cal.color = updates.color
        if (typeof updates.readOnly === 'boolean') cal.readOnly = updates.readOnly
        break
      }
    }
  }

  async function triggerSync() {
    return await $fetch('/api/sync/trigger', { method: 'POST' })
  }

  const allCalendars = computed(() => {
    return accounts.value.flatMap((acc) =>
      acc.calendars.map((cal) => ({
        ...cal,
        accountLabel: acc.label,
        provider: acc.provider,
      }))
    )
  })

  const visibleCalendarIds = computed(() => {
    return new Set(allCalendars.value.filter((c) => c.visible).map((c) => c.id))
  })

  const writableCalendars = computed(() => {
    return allCalendars.value.filter((c) => !c.readOnly && c.visible)
  })

  return {
    accounts,
    loading,
    allCalendars,
    visibleCalendarIds,
    writableCalendars,
    fetchAccounts,
    addCalDAVAccount,
    deleteAccount,
    updateCalendar,
    triggerSync,
  }
}
