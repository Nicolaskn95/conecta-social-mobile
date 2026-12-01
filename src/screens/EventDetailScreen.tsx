import { useFocusEffect } from '@react-navigation/native'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useCallback, useState } from 'react'
import { ActivityIndicator, Alert, Linking, Platform, ScrollView, Text, View } from 'react-native'

import type { EventsStackParams } from '../navigation/EventsStack'
import { getApiErrorMessage } from '../services/apiError'
import { getEvent } from '../services/eventService'
import { colors } from '../theme/colors'
import type { IEvent } from '../types/event'
import { eventAddress, eventDateTime, localDayStart } from '../utils/eventPresentation'
import { getInstagramPostUrlFromEmbedHtml } from '../utils/instagramEmbed'
import { EventBadge, EventButton, eventStyles } from './EventUi'

async function openLink(url: string, label: string) {
  try {
    await Linking.openURL(url)
  } catch {
    Alert.alert('Não foi possível abrir', `Tente abrir ${label} novamente.`)
  }
}

export function EventDetailScreen({
  route,
}: NativeStackScreenProps<EventsStackParams, 'EventDetail'>) {
  const { id } = route.params
  const [result, setResult] = useState<{ event?: IEvent; error?: string }>({})
  const [revision, setRevision] = useState(0)

  useFocusEffect(
    useCallback(() => {
      const controller = new AbortController()
      setResult({})
      getEvent(id, controller.signal)
        .then((event) => {
          if (!controller.signal.aborted) setResult({ event })
        })
        .catch((error: unknown) => {
          if (!controller.signal.aborted)
            setResult({ error: getApiErrorMessage(error, 'Não foi possível abrir o evento.') })
        })
      return () => controller.abort()
    }, [id, revision])
  )

  if (!result.event)
    return (
      <View style={[eventStyles.screen, eventStyles.center]}>
        {result.error ? (
          <>
            <Text accessibilityRole="alert" style={eventStyles.error}>
              {result.error}
            </Text>
            <EventButton
              text="Tentar novamente"
              onPress={() => setRevision((value) => value + 1)}
            />
          </>
        ) : (
          <ActivityIndicator color={colors.primaryAction} accessibilityLabel="Carregando evento" />
        )}
      </View>
    )

  const { event } = result
  const address = eventAddress(event)
  const query = address && encodeURIComponent(address.replace(/\n/g, ', '))
  const mapUrl =
    Platform.OS === 'ios'
      ? `https://maps.apple.com/?q=${query}`
      : `https://www.google.com/maps/search/?api=1&query=${query}`
  const instagram = getInstagramPostUrlFromEmbedHtml(event.embedded_instagram || '')

  return (
    <ScrollView style={eventStyles.screen} contentContainerStyle={eventStyles.content}>
      <View style={eventStyles.card}>
        <Text accessibilityRole="header" style={eventStyles.title}>
          {event.name}
        </Text>
        <EventBadge event={event} today={localDayStart()} />
        <Text style={eventStyles.body}>{eventDateTime(event.date)}</Text>
      </View>
      {Boolean(event.description?.trim()) && (
        <View style={eventStyles.card}>
          <Text accessibilityRole="header" style={eventStyles.heading}>
            Sobre o evento
          </Text>
          <Text style={eventStyles.body}>{event.description}</Text>
        </View>
      )}
      <View style={eventStyles.card}>
        <Text accessibilityRole="header" style={eventStyles.heading}>
          Local
        </Text>
        <Text style={eventStyles.body}>{address || 'Endereço a confirmar.'}</Text>
        {address && (
          <EventButton
            text="Abrir no mapa"
            icon="map-outline"
            onPress={() => openLink(mapUrl, 'o mapa')}
          />
        )}
      </View>
      {event.attendance != null && (
        <View style={eventStyles.card}>
          <Text accessibilityRole="header" style={eventStyles.heading}>
            Total de participantes
          </Text>
          <Text style={eventStyles.body}>{event.attendance}</Text>
        </View>
      )}
      {instagram && (
        <EventButton
          text="Ver publicação no Instagram"
          icon="logo-instagram"
          onPress={() => openLink(instagram, 'o Instagram')}
        />
      )}
    </ScrollView>
  )
}
