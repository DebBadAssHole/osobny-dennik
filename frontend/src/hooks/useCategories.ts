import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import client from '../api/client'
import type { Category } from '../types'
import { queryKeys } from '../api/queryKeys'
import { useToast } from '../components/ui/Toast'

function getErrorDetail(error: unknown): string | null {
  const detail = (error as { response?: { data?: { detail?: string } } })?.response?.data?.detail
  return typeof detail === 'string' ? detail : null
}

const api = {
  getAll: async () => {
    const res = await client.get<Category[]>('/api/categories')
    return res.data
  },
  create: async (req: { name: string; color: string }) => {
    const res = await client.post<Category>('/api/categories', req)
    return res.data
  },
  delete: async (id: number) => {
    await client.delete(`/api/categories/${id}`)
  },
}

export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories.all(),
    queryFn: api.getAll,
    staleTime: 1000 * 60 * 5,
  })
}

export function useCreateCategory() {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  return useMutation({
    mutationKey: ['create category'],
    mutationFn: (req: { name: string; color: string }) => api.create(req),
    onSuccess() {
      void queryClient.invalidateQueries({ queryKey: queryKeys.categories.all() })
      toast('success', 'Kategória bola pridaná.')
    },
    onError(error: unknown) {
      toast('error', getErrorDetail(error) ?? 'Chyba.')
    },
  })
}

export function useDeleteCategory() {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  return useMutation({
    mutationKey: ['delete category'],
    mutationFn: (id: number) => api.delete(id),
    onSuccess(_data, id) {
      queryClient.setQueryData<Category[]>(queryKeys.categories.all(), (old) => old?.filter((c) => c.id !== id) ?? [])
      void queryClient.invalidateQueries({ queryKey: queryKeys.entries.all() })
      toast('success', 'Kategória bola vymazaná.')
    },
    onError(error: unknown) {
      toast('error', getErrorDetail(error) ?? 'Chyba.')
    },
  })
}
