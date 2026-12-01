import { useState } from 'react'
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { dateLabel } from './RegistryDetails'
import { Input, RegistryButton, pageStyles } from './RegistryUi'

function todayDate() {
  const today = new Date()
  return [today.getFullYear(), today.getMonth() + 1, today.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-')
}

function formatInput(text: string) {
  const digits = text.replace(/\D/g, '').slice(0, 8)
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join('/')
}

export function validBirthDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '0001-01-01' || value > todayDate())
    return false
  const date = new Date(value)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export function BirthDatePicker({
  value,
  onClose,
  onSelect,
}: {
  value: string
  onClose: () => void
  onSelect: (date: string) => void
}) {
  const [input, setInput] = useState(() => dateLabel(value))
  const iso = input.split('/').reverse().join('-')
  const valid = validBirthDate(iso)
  const error = input.length === 10 && !valid ? 'Informe uma data válida, até hoje.' : undefined

  function confirm() {
    if (valid) onSelect(iso)
  }

  return (
    <Modal animationType="fade" transparent onRequestClose={onClose}>
      <SafeAreaView style={styles.overlay} edges={['top', 'bottom', 'left', 'right']}>
        <KeyboardAvoidingView
          style={pageStyles.grow}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.dialogContainer}
          >
            <View accessibilityViewIsModal style={[pageStyles.card, styles.dialog]}>
              <Text accessibilityRole="header" style={pageStyles.title}>
                Data de nascimento
              </Text>
              <Input
                label="Dia, mês e ano"
                placeholder="DD/MM/AAAA"
                keyboardType="number-pad"
                autoFocus
                selectTextOnFocus
                maxLength={10}
                value={input}
                onChangeText={(text) => setInput(formatInput(text))}
                onSubmitEditing={confirm}
                error={error}
              />
              <RegistryButton title="Usar esta data" disabled={!valid} onPress={confirm} />
              <RegistryButton title="Cancelar" secondary onPress={onClose} />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  )
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(9, 9, 52, 0.44)' },
  dialogContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  dialog: {
    width: '100%',
    maxWidth: 400,
    padding: 20,
  },
})
