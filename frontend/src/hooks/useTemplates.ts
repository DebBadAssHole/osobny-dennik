import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import client from '../api/client'
import type { Template } from '../types'
import { queryKeys } from '../api/queryKeys'
import { useToast } from '../components/ui/Toast'

function getErrorDetail(error: unknown): string | null {
  const detail = (error as { response?: { data?: { detail?: string } } })?.response?.data?.detail
  return typeof detail === 'string' ? detail : null
}

const api = {
  getAll: async () => {
    const res = await client.get<Template[]>('/api/templates')
    return res.data
  },
  create: async (req: { name: string; content_template: string }) => {
    const res = await client.post<Template>('/api/templates', req)
    return res.data
  },
  delete: async (id: number) => {
    await client.delete(`/api/templates/${id}`)
  },
}

export function useTemplates() {
  return useQuery({
    queryKey: queryKeys.templates.all(),
    queryFn: api.getAll,
    staleTime: 1000 * 60 * 10,
  })
}

export function useCreateTemplate() {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  return useMutation({
    mutationKey: ['create template'],
    mutationFn: (req: { name: string; content_template: string }) => api.create(req),
    onSuccess(newTemplate) {
      queryClient.setQueryData<Template[]>(queryKeys.templates.all(), (old) => (old ? [...old, newTemplate] : [newTemplate]))
      toast('success', 'Šablóna bola uložená.')
    },
    onError(error: unknown) {
      toast('error', getErrorDetail(error) ?? 'Chyba.')
    },
  })
}

export function useDeleteTemplate() {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  return useMutation({
    mutationKey: ['delete template'],
    mutationFn: (id: number) => api.delete(id),
    onSuccess(_data, id) {
      queryClient.setQueryData<Template[]>(queryKeys.templates.all(), (old) => old?.filter((t) => t.id !== id) ?? [])
      toast('success', 'Šablóna bola vymazaná.')
    },
    onError(error: unknown) {
      toast('error', getErrorDetail(error) ?? 'Chyba.')
    },
  })
}
