import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect } from '@react-navigation/native'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useCallback, useState } from 'react'
import {
  ActivityIndicator,
  AppState,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'

import type { EventsStackParams } from '../navigation/EventsStack'
import { getApiErrorMessage } from '../services/apiError'
import { getEventsPaginated, type EventFilters } from '../services/eventService'
import { colors } from '../theme/colors'
import { fontFamilies } from '../theme/typography'
import type { EventsPaginatedResponse, IEvent } from '../types/event'
import {
  eventDateTime,
  eventLocality,
  eventSituation,
  localDayStart,
} from '../utils/eventPresentation'
import { EventBadge, EventButton, eventStyles } from './EventUi'

type Props = NativeStackScreenProps<EventsStackParams, 'EventsHome'>
type Section = 'upcoming' | 'pending' | 'history'
const sections = {
  upcoming: {
    title: 'Hoje e próximos eventos',
    empty: 'Nenhum evento agendado para hoje ou para os próximos dias.',
  },
  pending: { title: 'Aguardando conclusão', empty: 'Nenhum evento aguardando conclusão.' },
  history: { title: 'Concluídos e cancelados', empty: 'Nenhum evento concluído ou cancelado.' },
}

function pageFilters(section: Section, today: string): EventFilters {
  switch (section) {
    case 'upcoming':
      return { status: 'SCHEDULED', from: today, order: 'asc' }
    case 'pending':
      return { status: 'SCHEDULED', before: today, order: 'desc' }
    case 'history':
      return { status: 'COMPLETED,CANCELED', order: 'desc' }
  }
}

function EventSection({
  section,
  today,
  openEvent,
}: {
  section: Section
  today: string
  openEvent: (id: string) => void
}) {
  const [page, setPage] = useState(1)
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState<{
    key: string
    data?: EventsPaginatedResponse
    error?: string
  }>()
  const requestKey = `${page}:${revision}`

  useFocusEffect(
    useCallback(() => {
      const controller = new AbortController()
      getEventsPaginated(pageFilters(section, today), page, controller.signal)
        .then((data) => {
          if (!controller.signal.aborted) setResult({ key: requestKey, data })
        })
        .catch((error: unknown) => {
          if (!controller.signal.aborted)
            setResult({
              key: requestKey,
              error: getApiErrorMessage(error, 'Não foi possível carregar os eventos.'),
            })
        })
      return () => controller.abort()
    }, [page, requestKey, section, today])
  )

  const current = result?.key === requestKey ? result : undefined
  const data = current?.data
  const changePage = (next: number) => setPage(next)

  return (
    <View style={eventStyles.section}>
      <Text accessibilityRole="header" style={eventStyles.heading}>
        {sections[section].title}
      </Text>
      {!current && (
        <ActivityIndicator color={colors.primaryAction} accessibilityLabel="Carregando eventos" />
      )}
      {current?.error && (
        <View style={eventStyles.card}>
          <Text accessibilityRole="alert" style={eventStyles.error}>
            {current.error}
          </Text>
          <EventButton text="Tentar novamente" onPress={() => setRevision((old) => old + 1)} />
        </View>
      )}
      {data?.list.length === 0 && (
        <View style={eventStyles.card}>
          <Text style={eventStyles.body}>{sections[section].empty}</Text>
        </View>
      )}
      {data?.list.map((item) => (
        <EventCard
          key={item.id}
          item={item}
          today={new Date(today)}
          onPress={() => openEvent(item.id)}
        />
      ))}
      {data && (page > 1 || !data.is_last_page) && (
        <View style={eventStyles.row}>
          <EventButton
            text="Anterior"
            icon="chevron-back"
            disabled={page === 1}
            onPress={() => changePage(data.previous_page)}
          />
          <Text style={[eventStyles.body, eventStyles.grow, styles.page]}>Página {page}</Text>
          <EventButton
            text="Próxima"
            icon="chevron-forward"
            disabled={data.is_last_page}
            onPress={() => changePage(data.next_page)}
          />
        </View>
      )}
    </View>
  )
}

function EventCard({ item, today, onPress }: { item: IEvent; today: Date; onPress: () => void }) {
  const date = eventDateTime(item.date)
  const locality = eventLocality(item) || 'Local a confirmar'
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      accessibilityLabel={`${item.name}, ${date}, ${locality}, ${eventSituation(item, today).label}`}
      style={({ pressed }) => [eventStyles.card, eventStyles.row, pressed && eventStyles.disabled]}
    >
      <View style={[eventStyles.grow, styles.summary]}>
        <Text style={eventStyles.item}>{item.name}</Text>
        <View style={eventStyles.row}>
          <Ionicons name="calendar-outline" color={colors.primaryAction} size={16} />
          <Text style={[eventStyles.body, eventStyles.grow]}>{date}</Text>
        </View>
        <View style={eventStyles.row}>
          <Ionicons name="location-outline" color={colors.primaryAction} size={16} />
          <Text style={[eventStyles.body, eventStyles.grow]}>{locality}</Text>
        </View>
        <EventBadge event={item} today={today} />
      </View>
      <Ionicons name="chevron-forward" color={colors.primaryAction} size={19} />
    </Pressable>
  )
}

export function EventsListScreen({ navigation }: Props) {
  const [view, setView] = useState<'agenda' | 'history'>('agenda')
  const [today, setToday] = useState(() => localDayStart().toISOString())
  const [refresh, setRefresh] = useState(0)
  const openEvent = useCallback(
    (id: string) => navigation.navigate('EventDetail', { id }),
    [navigation]
  )

  useFocusEffect(
    useCallback(() => {
      let timer: ReturnType<typeof setTimeout>
      const update = () => {
        clearTimeout(timer)
        const now = new Date()
        setToday(localDayStart(now).toISOString())
        const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
        timer = setTimeout(update, tomorrow.getTime() - now.getTime() + 100)
      }
      update()
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') update()
      })
      return () => {
        clearTimeout(timer)
        subscription.remove()
      }
    }, [])
  )

  return (
    <View style={eventStyles.screen}>
      <View style={styles.tabBar}>
        {(['agenda', 'history'] as const).map((key) => (
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: view === key }}
            key={key}
            style={[styles.tab, view === key && styles.selectedTab]}
            onPress={() => setView(key)}
          >
            <Text style={[styles.tabText, view === key && styles.selectedText]}>
              {key === 'agenda' ? 'Agenda' : 'Histórico'}
            </Text>
          </Pressable>
        ))}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Atualizar eventos"
          style={({ pressed }) => [styles.refresh, pressed && eventStyles.disabled]}
          onPress={() => {
            setToday(localDayStart().toISOString())
            setRefresh((value) => value + 1)
          }}
        >
          <Ionicons name="refresh-outline" size={20} color={colors.primaryAction} />
        </Pressable>
      </View>
      <ScrollView key={view} contentContainerStyle={eventStyles.content}>
        {view === 'agenda' ? (
          <>
            <EventSection
              key={`upcoming-${today}-${refresh}`}
              section="upcoming"
              today={today}
              openEvent={openEvent}
            />
            <EventSection
              key={`pending-${today}-${refresh}`}
              section="pending"
              today={today}
              openEvent={openEvent}
            />
          </>
        ) : (
          <EventSection
            key={`history-${refresh}`}
            section="history"
            today={today}
            openEvent={openEvent}
          />
        )}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  tabBar: {
    marginHorizontal: 16,
    marginTop: 14,
    flexDirection: 'row',
    padding: 3,
    borderRadius: 11,
    backgroundColor: '#E4EDF3',
  },
  tab: {
    flex: 1,
    minHeight: 44,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  refresh: { width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  selectedTab: { backgroundColor: colors.white },
  tabText: { fontFamily: fontFamilies.semiBold, fontSize: 14, color: colors.mutedText },
  selectedText: { color: colors.primaryAction },
  summary: { gap: 6 },
  page: { textAlign: 'center' },
})
