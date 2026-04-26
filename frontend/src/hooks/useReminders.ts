import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import client from '../api/client'
import type { ReminderResponse } from '../types'
import { queryKeys } from '../api/queryKeys'
import { useToast } from '../components/ui/Toast'

function getErrorDetail(error: unknown): string | null {
  const detail = (error as { response?: { data?: { detail?: string } } })?.response?.data?.detail
  return typeof detail === 'string' ? detail : null
}

function showNotification(title: string, body: string) {
  if (Notification.permission === 'granted') {
    new Notification(title, { body, icon: '/favicon.ico' })
  }
}

const api = {
  getForEntry: async (entryId: number) => {
    const res = await client.get<ReminderResponse[]>(`/api/entries/${entryId}/reminders`)
    return res.data
  },
  getDue: async () => {
    const res = await client.get<ReminderResponse[]>('/api/reminders/due')
    return res.data
  },
  create: async (entryId: number, req: { reminder_at: string }) => {
    const res = await client.post<ReminderResponse>(`/api/entries/${entryId}/reminders`, { reminder_at: req.reminder_at })
    return res.data
  },
  delete: async (reminderId: number) => {
    await client.delete(`/api/reminders/${reminderId}`)
  },
}

export function useReminders(entryId: number) {
  return useQuery({
    queryKey: queryKeys.reminders.forEntry(entryId),
    queryFn: () => api.getForEntry(entryId),
    enabled: !!entryId,
  })
}

export function useDueReminderPoller(enabled: boolean) {
  const queryClient = useQueryClient()
  return useQuery({
    queryKey: queryKeys.reminders.due(),
    queryFn: api.getDue,
    enabled,
    refetchInterval: 30_000,
    refetchIntervalInBackground: true,
    select(data) {
      data.forEach((reminder) => {
        showNotification('Osobný denník B', 'Pripomienka k záznamu!')
        void api.delete(reminder.id).then(() => {
          void queryClient.invalidateQueries({ queryKey: queryKeys.reminders.due() })
          void queryClient.invalidateQueries({ queryKey: queryKeys.entries.all() })
        })
      })
      return data
    },
  })
}

export function useCreateReminder(entryId: number) {
  const queryClient = useQueryClient()
  const { toast } = useToast()
  return useMutation({
    mutationKey: ['create reminder', entryId],
    mutationFn: (req: { reminder_at: string }) => api.create(entryId, req),
    onSuccess(newReminder) {
      queryClient.setQueryData<ReminderResponse[]>(queryKeys.reminders.forEntry(entryId), (old) =>
        old ? [...old, newReminder] : [newReminder],
      )
      void queryClient.invalidateQueries({ queryKey: queryKeys.entries.detail(entryId) })
      void queryClient.invalidateQueries({ queryKey: queryKeys.entries.all() })
      toast('info', 'Pripomienka bola nastavená.')
    },
    onError(error: unknown) {
      toast('error', getErrorDetail(error) ?? 'Zadajte platný budúci dátum.')
    },
  })
}

export function useDeleteReminder(entryId: number) {
  const queryClient = useQueryClient()
  const { toast } = useToast()
  return useMutation({
    mutationKey: ['delete reminder', entryId],
    mutationFn: (reminderId: number) => api.delete(reminderId),
    onSuccess(_data, reminderId) {
      queryClient.setQueryData<ReminderResponse[]>(queryKeys.reminders.forEntry(entryId), (old) =>
        old?.filter((r) => r.id !== reminderId) ?? [],
      )
      void queryClient.invalidateQueries({ queryKey: queryKeys.entries.detail(entryId) })
      void queryClient.invalidateQueries({ queryKey: queryKeys.entries.all() })
      toast('success', 'Pripomienka bola odstránená.')
    },
  })
}
