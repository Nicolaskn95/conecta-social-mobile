import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect } from '@react-navigation/native'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useCallback, useState, type ReactNode } from 'react'
import { ActivityIndicator, FlatList, Modal, Pressable, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import type { RegistryStackParams } from '../../navigation/RegistryStack'
import { getApiErrorMessage } from '../../services/apiError'
import { listFamilies } from '../../services/familyService'
import { listPeople } from '../../services/personService'
import type { RegistryPage } from '../../types/registry'
import { colors } from '../../theme/colors'
import type { IFamily } from '../../types/family'
import { Choice, ErrorText, pageStyles, RegistryButton } from './RegistryUi'

type ListRequest<T> = (
  page: number,
  search: string,
  signal: AbortSignal
) => Promise<RegistryPage<T>>

export function RegistryList<T extends { id: string }>({
  load,
  label,
  empty,
  header,
  renderRow,
}: {
  load: ListRequest<T>
  label: string
  empty: string
  header?: ReactNode
  renderRow: (item: T) => ReactNode
}) {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [retry, setRetry] = useState(0)
  const [result, setResult] = useState<{ key: string; data?: RegistryPage<T>; error?: string }>()
  const [refreshing, setRefreshing] = useState(false)
  const query = search.trim()
  const key = JSON.stringify([page, query, retry])
  const data = result?.key === key ? result.data : undefined
  const error = result?.key === key ? result.error : undefined

  useFocusEffect(
    useCallback(() => {
      const controller = new AbortController()
      const timer = setTimeout(
        () => {
          load(page, query, controller.signal)
            .then((data) => {
              if (!controller.signal.aborted) setResult({ key, data })
            })
            .catch((error) => {
              if (!controller.signal.aborted)
                setResult({
                  key,
                  error: getApiErrorMessage(error, 'Não foi possível carregar a lista.'),
                })
            })
            .finally(() => {
              if (!controller.signal.aborted) setRefreshing(false)
            })
        },
        query ? 220 : 0
      )
      return () => {
        clearTimeout(timer)
        controller.abort()
      }
    }, [load, page, query, key])
  )

  return (
    <View style={pageStyles.screen}>
      <View style={{ padding: 16, gap: 12 }}>
        {header}
        <TextInput
          accessibilityLabel={label}
          placeholder={label}
          placeholderTextColor={colors.mutedText}
          style={pageStyles.input}
          value={search}
          maxLength={120}
          autoCorrect={false}
          returnKeyType="search"
          onChangeText={(value) => {
            setSearch(value)
            setPage(1)
          }}
        />
      </View>
      <FlatList
        key={key}
        data={data?.list ?? []}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[pageStyles.content, { paddingTop: 0 }]}
        renderItem={({ item }) => <>{renderRow(item)}</>}
        refreshing={refreshing}
        onRefresh={() => {
          setRefreshing(true)
          setPage(1)
          setRetry((value) => value + 1)
        }}
        ListEmptyComponent={
          <View style={pageStyles.center}>
            {error ? (
              <>
                <ErrorText text={error} />
                <RegistryButton
                  title="Tentar novamente"
                  secondary
                  onPress={() => setRetry((value) => value + 1)}
                />
              </>
            ) : data ? (
              <Text style={pageStyles.body}>
                {query ? 'Nenhum resultado para esta busca.' : empty}
              </Text>
            ) : (
              !refreshing && (
                <ActivityIndicator
                  color={colors.primaryAction}
                  accessibilityLabel="Carregando lista"
                />
              )
            )}
          </View>
        }
        ListFooterComponent={
          data && (page > 1 || !data.is_last_page) ? (
            <View style={pageStyles.row}>
              <RegistryButton
                secondary
                title="Anterior"
                disabled={page === 1}
                onPress={() => setPage(data.previous_page)}
              />
              <Text style={[pageStyles.body, pageStyles.grow]}>Página {page}</Text>
              <RegistryButton
                secondary
                title="Próxima"
                disabled={data.is_last_page}
                onPress={() => setPage(data.next_page)}
              />
            </View>
          ) : null
        }
      />
    </View>
  )
}

export function RegistryListRow({
  title,
  subtitle,
  onPress,
}: {
  title: string
  subtitle?: string
  onPress: () => void
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[title, subtitle].filter(Boolean).join(', ')}
      onPress={onPress}
      style={({ pressed }) => [pageStyles.card, pageStyles.row, pressed && pageStyles.disabled]}
    >
      <View style={pageStyles.grow}>
        <Text style={pageStyles.heading}>{title}</Text>
        {subtitle && <Text style={pageStyles.body}>{subtitle}</Text>}
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.primaryAction} />
    </Pressable>
  )
}

export function familyLocation(family: IFamily) {
  return [family.neighborhood, family.city].filter(Boolean).join(' · ')
}

export function RegistryHome({
  navigation,
}: NativeStackScreenProps<RegistryStackParams, 'RegistryHome'>) {
  const [section, setSection] = useState<'families' | 'people'>('families')
  const families = section === 'families'
  const header = (
    <>
      <View style={pageStyles.wrap}>
        <Choice title="Famílias" selected={families} onPress={() => setSection('families')} />
        <Choice title="Pessoas" selected={!families} onPress={() => setSection('people')} />
      </View>
      <RegistryButton
        icon="add"
        title={families ? 'Nova família' : 'Nova pessoa'}
        onPress={() =>
          families ? navigation.navigate('FamilyForm', {}) : navigation.navigate('PersonForm', {})
        }
      />
    </>
  )
  return families ? (
    <RegistryList
      key="families"
      load={listFamilies}
      label="Buscar família por nome"
      empty="Nenhuma família cadastrada."
      header={header}
      renderRow={(item) => (
        <RegistryListRow
          title={item.name}
          subtitle={familyLocation(item)}
          onPress={() => navigation.navigate('FamilyDetail', { id: item.id })}
        />
      )}
    />
  ) : (
    <RegistryList
      key="people"
      load={listPeople}
      label="Buscar pessoa por nome"
      empty="Nenhuma pessoa cadastrada."
      header={header}
      renderRow={(item) => (
        <RegistryListRow
          title={[item.name, item.surname].join(' ')}
          subtitle={item.family?.name}
          onPress={() => navigation.navigate('PersonDetail', { id: item.id })}
        />
      )}
    />
  )
}

export function FamilyPeopleScreen({
  navigation,
  route,
}: NativeStackScreenProps<RegistryStackParams, 'FamilyPeople'>) {
  const { id, name } = route.params
  const load = useCallback(
    (page: number, search: string, signal: AbortSignal) => listPeople(page, search, signal, id),
    [id]
  )
  return (
    <RegistryList
      load={load}
      label="Buscar pessoa por nome"
      empty="Nenhuma pessoa vinculada a esta família."
      header={
        <Text accessibilityRole="header" style={pageStyles.title}>
          {name}
        </Text>
      }
      renderRow={(item) => (
        <RegistryListRow
          title={`${item.name} ${item.surname}`}
          onPress={() => navigation.navigate('PersonDetail', { id: item.id })}
        />
      )}
    />
  )
}

export function FamilyPicker({
  onSelect,
  onClose,
}: {
  onSelect: (family: IFamily) => void
  onClose: () => void
}) {
  return (
    <Modal animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={pageStyles.screen} edges={['top', 'bottom']}>
        <RegistryList
          load={listFamilies}
          label="Buscar família por nome"
          empty="Nenhuma família ativa."
          header={
            <View style={pageStyles.row}>
              <Text accessibilityRole="header" style={[pageStyles.title, pageStyles.grow]}>
                Escolher família
              </Text>
              <RegistryButton title="Fechar" onPress={onClose} secondary />
            </View>
          }
          renderRow={(item) => (
            <RegistryListRow
              title={item.name}
              subtitle={familyLocation(item)}
              onPress={() => onSelect(item)}
            />
          )}
        />
      </SafeAreaView>
    </Modal>
  )
}
