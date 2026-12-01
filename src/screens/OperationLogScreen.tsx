import { useFocusEffect, useIsFocused } from '@react-navigation/native'
import axios from 'axios'
import React, { useCallback, useState } from 'react'
import {
  ActivityIndicator,
  AppState,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'

import { useAuth } from '../auth/useAuth'
import { getAuditLogs, type AuditLogPage } from '../services/auditLogService'
import { colors } from '../theme/colors'
import { fontFamilies } from '../theme/typography'

const entityLabels: Record<string, string> = {
  FAMILY: 'Família',
  BENEFICIARY: 'Beneficiário',
  NEED: 'Necessidade',
  DONATION: 'Doação',
  DONATION_TO_FAMILY: 'Destinação',
  EVENT: 'Evento',
}

const dateFormatter = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
})

type PageResult = { data: AuditLogPage } | { error: 'forbidden' | 'expired' | 'network' }

export function OperationLogScreen() {
  const { token, signOut } = useAuth()
  const isFocused = useIsFocused()
  const [page, setPage] = useState(1)
  const [refresh, setRefresh] = useState(0)
  const [loaded, setLoaded] = useState<{
    token: string
    page: number
    refresh: number
    result: PageResult
  } | null>(null)

  const current =
    isFocused && loaded?.token === token && loaded?.page === page && loaded?.refresh === refresh
      ? loaded.result
      : null

  useFocusEffect(
    useCallback(() => {
      setLoaded(null)
      if (!token) return

      const controller = new AbortController()
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') setRefresh((value) => value + 1)
      })
      const finish = (result: PageResult) => {
        if (!controller.signal.aborted) setLoaded({ token, page, refresh, result })
      }
      getAuditLogs(page, controller.signal)
        .then((data) => finish({ data }))
        .catch((error: unknown) => {
          const status = axios.isAxiosError(error) ? error.response?.status : undefined
          finish({ error: status === 403 ? 'forbidden' : status === 401 ? 'expired' : 'network' })
        })

      return () => {
        controller.abort()
        subscription.remove()
      }
    }, [page, refresh, token])
  )

  if (!current) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator
          size="large"
          color={colors.primary}
          accessibilityLabel="Carregando atividades"
        />
      </View>
    )
  }

  if ('error' in current) {
    return (
      <View style={styles.centered}>
        <Text accessibilityRole="alert" style={styles.empty}>
          {current.error === 'forbidden'
            ? 'Somente administradores podem consultar os logs de atividades.'
            : current.error === 'expired'
              ? 'Sua sessão expirou. Entre novamente para continuar.'
              : 'Não foi possível carregar as atividades.'}
        </Text>
        {current.error !== 'forbidden' && (
          <TouchableOpacity
            accessibilityRole="button"
            style={styles.button}
            onPress={current.error === 'expired' ? signOut : () => setRefresh((value) => value + 1)}
          >
            <Text style={styles.buttonText}>
              {current.error === 'expired' ? 'Voltar ao login' : 'Tentar novamente'}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    )
  }

  const { items, hasNextPage } = current.data

  return (
    <FlatList
      style={styles.screen}
      data={items}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.list}
      ListEmptyComponent={<Text style={styles.empty}>Nenhuma atividade encontrada.</Text>}
      renderItem={({ item }) => (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.entity}>{entityLabels[item.entity_type] ?? item.entity_type}</Text>
            <Text style={styles.meta}>{dateFormatter.format(new Date(item.created_at))}</Text>
          </View>
          <Text style={styles.message}>{item.message}</Text>
          <Text style={styles.meta}>{item.actor_name || 'Autor não identificado'}</Text>
        </View>
      )}
      refreshing={false}
      onRefresh={() => {
        setPage(1)
        setRefresh((value) => value + 1)
      }}
      ListFooterComponent={
        page > 1 || hasNextPage ? (
          <View style={styles.pagination}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityState={{ disabled: page === 1 }}
              disabled={page === 1}
              style={[styles.button, page === 1 && styles.disabled]}
              onPress={() => setPage(page - 1)}
            >
              <Text style={styles.buttonText}>Anterior</Text>
            </TouchableOpacity>
            <Text style={styles.meta}>Página {page}</Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityState={{ disabled: !hasNextPage }}
              disabled={!hasNextPage}
              style={[styles.button, !hasNextPage && styles.disabled]}
              onPress={() => setPage(page + 1)}
            >
              <Text style={styles.buttonText}>Próxima</Text>
            </TouchableOpacity>
          </View>
        ) : null
      }
    />
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    padding: 24,
    backgroundColor: colors.background,
  },
  list: { padding: 16, paddingBottom: 32 },
  card: {
    gap: 6,
    borderWidth: 1,
    borderColor: colors.tertiary,
    borderRadius: 10,
    padding: 14,
    marginBottom: 10,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  entity: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 13,
    color: colors.primary,
  },
  meta: {
    fontFamily: fontFamilies.regular,
    fontSize: 13,
    color: colors.mutedText,
  },
  message: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 16,
    color: colors.text,
    lineHeight: 22,
  },
  empty: {
    fontFamily: fontFamilies.regular,
    fontSize: 15,
    color: colors.mutedText,
    textAlign: 'center',
  },
  pagination: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  button: {
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: 8,
    paddingHorizontal: 12,
    backgroundColor: colors.header_sidebar_color,
  },
  disabled: { opacity: 0.45 },
  buttonText: { fontFamily: fontFamilies.semiBold, fontSize: 14, color: colors.text },
})
