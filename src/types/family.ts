export interface IFamily {
  id: string
  name: string
  street: string
  number: string
  neighborhood: string
  city: string
  state: string
  cep: string
  monthly_income_cents?: number | null
  housing_description?: string | null
  preferred_delivery_mode?: DeliveryPreference | null
  active?: boolean
  created_at?: string
  updated_at?: string
}

export type DeliveryPreference = 'PICKUP' | 'DELIVERY'

export type FamilyInput = Pick<
  IFamily,
  'name' | 'street' | 'number' | 'neighborhood' | 'city' | 'state' | 'cep'
> & {
  monthly_income_cents?: number | null
  housing_description?: string | null
  preferred_delivery_mode?: DeliveryPreference | null
}
