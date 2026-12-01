import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect } from '@react-navigation/native'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import React, { useCallback, useState } from 'react'
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native'

import { useAuth } from '../auth/useAuth'
import type { ProfileStackParamList } from '../navigation/ProfileStack'
import { getAuditSession } from '../services/auditLogService'
import { colors } from '../theme/colors'
import { fontFamilies } from '../theme/typography'

export function ProfileScreen({
  navigation,
}: NativeStackScreenProps<ProfileStackParamList, 'ProfileHome'>) {
  const { signOut, token } = useAuth()
  const [adminToken, setAdminToken] = useState<string | null>(null)

  useFocusEffect(
    useCallback(() => {
      setAdminToken(null)
      if (!token) return

      const controller = new AbortController()
      getAuditSession(controller.signal)
        .then(({ role }) => {
          if (!controller.signal.aborted && role === 'ADMIN') setAdminToken(token)
        })
        .catch(() => {})

      return () => controller.abort()
    }, [token])
  )

  const handleSignOut = () => {
    Alert.alert('Sair', 'Deseja sair da conta?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: signOut },
    ])
  }

  return (
    <View style={styles.container}>
      <Text style={styles.subtitle}>Usuário logado</Text>
      {token && adminToken === token && (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Logs de atividades"
          style={styles.auditLink}
          onPress={() => navigation.navigate('ActivityLogs')}
        >
          <Ionicons name="list-outline" size={22} color={colors.primary} />
          <Text style={styles.auditLabel}>Logs de atividades</Text>
          <Ionicons name="chevron-forward" size={20} color={colors.primary} />
        </TouchableOpacity>
      )}
      <TouchableOpacity accessibilityRole="button" style={styles.btnDanger} onPress={handleSignOut}>
        <Text style={styles.btnDangerText}>Sair</Text>
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 24 },
  auditLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 20,
    padding: 14,
    minHeight: 48,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.tertiary,
    backgroundColor: colors.header_sidebar_color,
  },
  auditLabel: {
    flex: 1,
    fontFamily: fontFamilies.semiBold,
    fontSize: 16,
    color: colors.text,
  },
  subtitle: {
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    color: colors.mutedText,
    marginTop: 8,
  },
  btnDanger: {
    backgroundColor: colors.danger,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 24,
  },
  btnDangerText: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 16,
    color: colors.white,
  },
})
