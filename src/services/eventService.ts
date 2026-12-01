import { api } from './api'
import type { IEvent, EventsPaginatedResponse } from '../types/event'

export interface EventFilters {
  status: string
  from?: string
  before?: string
  order?: 'asc' | 'desc'
}

export async function getEventsPaginated(
  filters: EventFilters,
  page: number,
  signal: AbortSignal
): Promise<EventsPaginatedResponse> {
  const { data } = await api.get<{ data: EventsPaginatedResponse }>('/events/paginated', {
    params: { ...filters, page, size: 5 },
    signal,
  })
  return data.data
}

export async function getEvent(id: string, signal: AbortSignal): Promise<IEvent> {
  const { data } = await api.get<{ data: IEvent }>(`/events/${encodeURIComponent(id)}`, { signal })
  return data.data
}
