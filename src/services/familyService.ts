import { api } from './api'
import type { RegistryPage } from '../types/registry'
import type { FamilyInput, IFamily } from '../types/family'

type ApiResponse<T> = { data?: T; list?: T }

function unwrap<T>(res: { data?: ApiResponse<T> | T }): T {
  const d = res.data
  if (d == null) return undefined as T
  if (Array.isArray(d)) return d as T
  if (typeof d === 'object' && 'data' in d) return (d as ApiResponse<T>).data as T
  if (typeof d === 'object' && 'list' in d) return (d as ApiResponse<T>).list as T
  return d as T
}

export async function getActiveFamilies(): Promise<IFamily[]> {
  const res = await api.get<{ data?: IFamily[] }>('/families')
  const data = unwrap<IFamily[]>(res.data)
  return Array.isArray(data) ? data : []
}

export async function listFamilies(page: number, search: string, signal: AbortSignal) {
  const { data } = await api.get<{ data: RegistryPage<IFamily> }>('/families/paginated', {
    params: { page, size: 20, search: search || undefined },
    signal,
  })
  return data.data
}

export async function getFamily(id: string, signal: AbortSignal) {
  const { data } = await api.get<{ data: IFamily }>(`/families/${id}`, { signal })
  return data.data
}

export async function saveFamily(input: FamilyInput, id?: string) {
  const { data } = id
    ? await api.put<{ data: IFamily }>(`/families/${id}`, input)
    : await api.post<{ data: IFamily }>('/families', input)
  return data.data
}
