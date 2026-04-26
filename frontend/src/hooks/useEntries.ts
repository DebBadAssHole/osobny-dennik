import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { CreateEntryRequest, Entry, UpdateEntryRequest } from '../types'
import client from '../api/client'
import { queryKeys } from '../api/queryKeys'
import { useToast } from '../components/ui/Toast'

function getErrorDetail(error: unknown): string | null {
  const detail = (error as { response?: { data?: { detail?: string } } })?.response?.data?.detail
  return typeof detail === 'string' ? detail : null
}

const api = {
  getAll: async (cat?: string, kw?: string) => {
    const params: Record<string, string> = {}
    if (cat) params.category = cat
    if (kw) params.keyword = kw
    const res = await client.get<Entry[]>('/api/entries', { params })
    return res.data
  },
  getById: async (id: number) => {
    const res = await client.get<Entry>(`/api/entries/${id}`)
    return res.data
  },
  create: async (req: CreateEntryRequest) => {
    const res = await client.post<Entry>('/api/entries', req)
    return res.data
  },
  update: async (id: number, req: UpdateEntryRequest) => {
    const res = await client.put<Entry>(`/api/entries/${id}`, req)
    return res.data
  },
  delete: async (id: number) => {
    await client.delete(`/api/entries/${id}`)
  },
}

export function useEntries(category?: string, keyword?: string) {
  return useQuery({
    queryKey: queryKeys.entries.filtered(category, keyword),
    queryFn: () => api.getAll(category, keyword),
  })
}

export function useEntry(id: number) {
  return useQuery({
    queryKey: queryKeys.entries.detail(id),
    queryFn: () => api.getById(id),
    enabled: !!id,
  })
}

export function useCreateEntry() {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  return useMutation({
    mutationKey: ['create entry'],
    mutationFn: (req: CreateEntryRequest) => api.create(req),
    onSuccess() {
      void queryClient.invalidateQueries({ queryKey: queryKeys.entries.all() })
      toast('success', 'Záznam bol uložený.')
    },
    onError(error: unknown) {
      toast('error', getErrorDetail(error) ?? 'Chyba pri ukladaní.')
    },
  })
}

export function useUpdateEntry(id: number) {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  return useMutation({
    mutationKey: ['update entry', id],
    mutationFn: (req: UpdateEntryRequest) => api.update(id, req),
    onMutate: async (req) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.entries.detail(id) })
      const previous = queryClient.getQueryData<Entry>(queryKeys.entries.detail(id))
      queryClient.setQueryData<Entry>(queryKeys.entries.detail(id), (old) =>
        old ? { ...old, ...req, updated_at: new Date().toISOString() } : old,
      )
      return { previous }
    },
    onError(error: unknown, _req, context) {
      if (context?.previous) {
        queryClient.setQueryData(queryKeys.entries.detail(id), context.previous)
      }
      toast('error', getErrorDetail(error) ?? 'Chyba pri ukladaní.')
    },
    onSuccess() {
      void queryClient.invalidateQueries({ queryKey: queryKeys.entries.all() })
      void queryClient.invalidateQueries({ queryKey: queryKeys.entries.detail(id) })
      toast('success', 'Zmeny boli uložené.')
    },
  })
}

export function useDeleteEntry() {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  return useMutation({
    mutationKey: ['delete entry'],
    mutationFn: (id: number) => api.delete(id),
    onSuccess(_data, id) {
      queryClient.removeQueries({ queryKey: queryKeys.entries.detail(id) })
      void queryClient.invalidateQueries({ queryKey: queryKeys.entries.all() })
      toast('success', 'Záznam bol vymazaný.')
    },
    onError(error: unknown) {
      toast('error', getErrorDetail(error) ?? 'Chyba pri mazaní.')
    },
  })
}

export async function prefetchEntryById(id: number) {
  return api.getById(id)
}
