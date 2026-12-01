export type EventStatus = 'SCHEDULED' | 'COMPLETED' | 'CANCELED'

export interface IEvent {
  id: string
  name: string
  date: string
  status: EventStatus
  description?: string | null
  attendance?: number | null
  street?: string | null
  number?: string | null
  complement?: string | null
  neighborhood?: string | null
  city?: string | null
  state?: string | null
  cep?: string | null
  location?: string | null
  embedded_instagram?: string | null
}

export interface EventsPaginatedResponse {
  list: IEvent[]
  page: number
  next_page: number
  previous_page: number
  is_last_page: boolean
}
