import type { IEvent } from '../types/event'

export function localDayStart(now = new Date()) {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate())
}

export function eventSituation(event: IEvent, today: Date) {
  if (event.status === 'COMPLETED') return { label: 'Concluído', tone: 'completed' } as const
  if (event.status === 'CANCELED') return { label: 'Cancelado', tone: 'canceled' } as const
  if (new Date(event.date) < today)
    return { label: 'Aguardando conclusão', tone: 'pending' } as const
  return { label: 'Agendado', tone: 'scheduled' } as const
}

const dateTime = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeStyle: 'short' })

export function eventDateTime(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.valueOf()) ? 'Data a confirmar' : dateTime.format(date)
}

export function eventLocality(event: IEvent) {
  const cityState = [event.city, event.state].filter(Boolean).join(' / ')
  return [event.neighborhood, cityState].filter(Boolean).join(' · ') || event.location?.trim()
}

export function eventAddress(event: IEvent) {
  const streetLine = [event.street?.trim(), event.number?.trim()].filter(Boolean).join(', ')
  const locality = [event.neighborhood, event.city, event.state].filter(Boolean).join(', ')
  return (
    [streetLine, event.complement?.trim(), locality, event.cep && `CEP ${event.cep}`]
      .filter(Boolean)
      .join('\n') || event.location?.trim()
  )
}
