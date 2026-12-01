import { api } from './api'

export interface IAuditLog {
  id: string
  message: string
  entity_type: string
  actor_name: string | null
  created_at: string
}

export interface AuditLogPage {
  items: IAuditLog[]
  hasNextPage: boolean
}

export async function getAuditSession(signal: AbortSignal) {
  const { data } = await api.get<{ data: { role: string } }>('/auth/me', { signal })
  return data.data
}

export async function getAuditLogs(page: number, signal: AbortSignal): Promise<AuditLogPage> {
  const { data } = await api.get<{ data: AuditLogPage }>('/audit-logs', {
    params: { page },
    signal,
  })
  return data.data
}
