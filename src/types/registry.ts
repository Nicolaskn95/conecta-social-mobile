export type RegistryPage<T> = {
  list: T[]
  page: number
  is_last_page: boolean
  next_page: number
  previous_page: number
}
