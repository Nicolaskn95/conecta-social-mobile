import { api } from './api'
import type { IFamily } from '../types/family'
import type { RegistryPage } from '../types/registry'

export type PersonInput = {
  id_family: string
  name: string
  surname: string
  birth_date: string
  gender: string
  has_disability: boolean
  disability_details?: string | null
  cpf?: string | null
  rg?: string | null
  phone?: string | null
  email?: string | null
}

export type Person = PersonInput & {
  id: string
  active?: boolean
  family?: Pick<IFamily, 'id' | 'name' | 'active'>
}

export async function listPeople(
  page: number,
  search: string,
  signal: AbortSignal,
  familyId?: string
) {
  const { data } = await api.get<{ data: RegistryPage<Person> }>('/beneficiaries/paginated', {
    params: { page, size: 20, search: search || undefined, family_id: familyId },
    signal,
  })
  return data.data
}

export async function getPerson(id: string, signal: AbortSignal) {
  const { data } = await api.get<{ data: Person }>(`/beneficiaries/${id}`, { signal })
  return data.data
}

export async function savePerson(input: PersonInput) {
  const { data } = await api.post<{ data: Person }>('/beneficiaries', input)
  return data.data
}

export async function updatePerson(id: string, input: Partial<PersonInput>) {
  const { data } = await api.put<{ data: Person }>(`/beneficiaries/${id}`, input)
  return data.data
}
