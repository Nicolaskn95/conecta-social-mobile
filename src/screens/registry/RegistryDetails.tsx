import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useCallback } from 'react'
import { Text, View } from 'react-native'
import type { RegistryStackParams } from '../../navigation/RegistryStack'
import { getFamily } from '../../services/familyService'
import { getPerson, listPeople } from '../../services/personService'
import {
  DetailsRow,
  FormPage,
  LoadingRecord,
  OptionalSection,
  pageStyles,
  RegistryButton,
  useRegistryRecord,
} from './RegistryUi'
import { RegistryListRow } from './RegistryLists'

export const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
export const dateLabel = (date: string) => date.slice(0, 10).split('-').reverse().join('/')

export function FamilyDetailScreen({
  navigation,
  route,
}: NativeStackScreenProps<RegistryStackParams, 'FamilyDetail'>) {
  const { id } = route.params
  const load = useCallback(
    async (signal: AbortSignal) => {
      const [family, people] = await Promise.all([
        getFamily(id, signal),
        listPeople(1, '', signal, id),
      ])
      return { family, people }
    },
    [id]
  )
  const record = useRegistryRecord(load)
  if (!record.data) return <LoadingRecord {...record} />
  const { family, people } = record.data
  const delivery =
    family.preferred_delivery_mode === 'PICKUP'
      ? 'Retirada'
      : family.preferred_delivery_mode === 'DELIVERY'
        ? 'Entrega'
        : null
  return (
    <FormPage>
      <View style={pageStyles.card}>
        <Text accessibilityRole="header" style={pageStyles.title}>
          {family.name}
        </Text>
        {family.active === false && <Text style={pageStyles.error}>Família inativa</Text>}
        <DetailsRow
          label="Endereço"
          value={`${family.street}, ${family.number}\n${family.neighborhood} · ${family.city}/${family.state}\nCEP ${family.cep}`}
        />
        <RegistryButton
          title="Editar família"
          icon="pencil-outline"
          onPress={() => navigation.navigate('FamilyForm', { id })}
          secondary
        />
      </View>
      <View style={pageStyles.card}>
        <Text accessibilityRole="header" style={pageStyles.heading}>
          Pessoas da família
        </Text>
        {people.list.length === 0 && <Text style={pageStyles.body}>Nenhuma pessoa vinculada.</Text>}
        {people.list.slice(0, 4).map((person) => (
          <RegistryListRow
            key={person.id}
            title={`${person.name} ${person.surname}`}
            onPress={() => navigation.push('PersonDetail', { id: person.id })}
          />
        ))}
        {(people.list.length > 4 || !people.is_last_page) && (
          <RegistryButton
            title="Ver todas as pessoas"
            secondary
            onPress={() => navigation.navigate('FamilyPeople', { id, name: family.name })}
          />
        )}
        {family.active !== false && (
          <RegistryButton
            title="Adicionar pessoa"
            icon="add"
            onPress={() => navigation.navigate('PersonForm', { family: { id, name: family.name } })}
          />
        )}
      </View>
      <OptionalSection title="Informações adicionais">
        <DetailsRow
          label="Renda mensal familiar aproximada"
          value={
            family.monthly_income_cents != null
              ? currency.format(family.monthly_income_cents / 100)
              : null
          }
        />
        <DetailsRow label="Descrição da moradia" value={family.housing_description} />
        <DetailsRow label="Preferência de recebimento" value={delivery} />
      </OptionalSection>
    </FormPage>
  )
}

export function PersonDetailScreen({
  navigation,
  route,
}: NativeStackScreenProps<RegistryStackParams, 'PersonDetail'>) {
  const { id } = route.params
  const load = useCallback((signal: AbortSignal) => getPerson(id, signal), [id])
  const record = useRegistryRecord(load)
  if (!record.data) return <LoadingRecord {...record} />
  const person = record.data
  return (
    <FormPage>
      <View style={pageStyles.card}>
        <Text accessibilityRole="header" style={pageStyles.title}>
          {person.name} {person.surname}
        </Text>
        {person.active === false && <Text style={pageStyles.error}>Pessoa inativa</Text>}
        <DetailsRow label="Data de nascimento" value={dateLabel(person.birth_date)} />
        <DetailsRow label="Gênero" value={person.gender} />
        <DetailsRow label="Possui deficiência" value={person.has_disability ? 'Sim' : 'Não'} />
        {person.has_disability && (
          <DetailsRow label="Detalhes da deficiência" value={person.disability_details} />
        )}
        <RegistryButton
          title="Editar pessoa"
          icon="pencil-outline"
          onPress={() => navigation.navigate('PersonForm', { id })}
          secondary
        />
      </View>
      <View style={pageStyles.card}>
        <Text style={pageStyles.heading}>Família vinculada</Text>
        <RegistryListRow
          title={person.family?.name || 'Ver família'}
          subtitle={person.family?.active === false ? 'Família inativa' : undefined}
          onPress={() => navigation.navigate('FamilyDetail', { id: person.id_family })}
        />
      </View>
      <OptionalSection title="Contato e documentos">
        <DetailsRow label="Telefone" value={person.phone} />
        <DetailsRow label="E-mail" value={person.email} />
        <DetailsRow label="CPF" value={person.cpf} />
        <DetailsRow label="RG" value={person.rg} />
      </OptionalSection>
    </FormPage>
  )
}
