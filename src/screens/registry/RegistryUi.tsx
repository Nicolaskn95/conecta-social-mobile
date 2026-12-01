import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect } from '@react-navigation/native'
import { useCallback, useRef, useState, type ReactNode } from 'react'
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native'
import { colors } from '../../theme/colors'
import { fontFamilies } from '../../theme/typography'
import { getApiErrorMessage } from '../../services/apiError'

export const pageStyles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F3F7FA' },
  content: { padding: 16, paddingBottom: 36, gap: 14 },
  card: {
    backgroundColor: colors.white,
    borderColor: '#DCE5EC',
    borderWidth: 1,
    borderRadius: 14,
    padding: 15,
    gap: 12,
  },
  title: { color: colors.text, fontSize: 22, fontFamily: fontFamilies.bold },
  heading: { color: colors.text, fontSize: 16, fontFamily: fontFamilies.semiBold },
  body: { color: colors.mutedText, fontSize: 14, fontFamily: fontFamilies.regular, lineHeight: 20 },
  error: { color: colors.danger, fontSize: 14, fontFamily: fontFamilies.semiBold },
  center: { alignItems: 'center', padding: 20, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  grow: { flex: 1 },
  input: {
    backgroundColor: colors.white,
    borderColor: '#BACBD8',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 9,
    minHeight: 44,
    color: colors.text,
    fontSize: 15,
    fontFamily: fontFamilies.regular,
  },
  button: {
    minHeight: 44,
    borderRadius: 9,
    paddingHorizontal: 12,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    flexDirection: 'row',
    backgroundColor: colors.primaryAction,
  },
  secondary: { backgroundColor: '#EAF3F8' },
  buttonText: {
    color: colors.white,
    fontSize: 14,
    fontFamily: fontFamilies.semiBold,
    flexShrink: 1,
  },
  secondaryText: { color: colors.primaryAction },
  disabled: { opacity: 0.55 },
  choices: { borderWidth: 1, borderColor: '#BCD4E1', backgroundColor: colors.white },
  selected: { backgroundColor: colors.header_sidebar_color, borderColor: colors.primaryAction },
  alertBox: { backgroundColor: '#FFF2F2', padding: 12, borderRadius: 8, gap: 3 },
  divider: { borderTopWidth: 1, borderTopColor: '#DFE8EE', paddingTop: 12 },
})

export function RegistryButton({
  title,
  onPress,
  icon,
  secondary,
  disabled,
}: {
  title: string
  onPress: () => void
  icon?: keyof typeof Ionicons.glyphMap
  secondary?: boolean
  disabled?: boolean
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        pageStyles.button,
        secondary && pageStyles.secondary,
        (pressed || disabled) && pageStyles.disabled,
      ]}
    >
      {icon && (
        <Ionicons name={icon} color={secondary ? colors.primaryAction : colors.white} size={18} />
      )}
      <Text style={[pageStyles.buttonText, secondary && pageStyles.secondaryText]}>{title}</Text>
    </Pressable>
  )
}

export function Input({
  label,
  error,
  ...props
}: TextInputProps & { label: string; error?: string }) {
  return (
    <View style={{ gap: 5 }}>
      <Text style={pageStyles.heading}>{label}</Text>
      <TextInput
        {...props}
        accessibilityLabel={label}
        placeholderTextColor={colors.mutedText}
        style={[
          pageStyles.input,
          props.multiline && { minHeight: 76, textAlignVertical: 'top' },
          error && { borderColor: colors.danger },
        ]}
      />
      {error && <ErrorText text={error} />}
    </View>
  )
}

export function ErrorText({ text }: { text: string }) {
  return (
    <Text accessibilityRole="alert" style={pageStyles.error}>
      {text}
    </Text>
  )
}

export function Choice({
  title,
  selected,
  onPress,
}: {
  title: string
  selected: boolean
  onPress: () => void
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[pageStyles.button, pageStyles.choices, selected && pageStyles.selected]}
    >
      {selected && <Ionicons name="checkmark" color={colors.primaryAction} size={16} />}
      <Text style={[pageStyles.buttonText, pageStyles.secondaryText]}>{title}</Text>
    </Pressable>
  )
}

export function DetailsRow({ label, value }: { label: string; value?: string | null }) {
  return (
    <View>
      <Text style={pageStyles.heading}>{label}</Text>
      <Text style={pageStyles.body}>{value || 'Não informado'}</Text>
    </View>
  )
}

export function FormPage({ children }: { children: ReactNode }) {
  return (
    <KeyboardAvoidingView
      style={pageStyles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={100}
    >
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={pageStyles.content}>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

export function OptionalSection({
  title,
  children,
  forceOpen = false,
}: {
  title: string
  children: ReactNode
  forceOpen?: boolean
}) {
  const [open, setOpen] = useState(false)
  const expanded = open || forceOpen
  return (
    <View style={pageStyles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={title}
        hitSlop={8}
        onPress={() => setOpen(!open)}
        style={pageStyles.row}
      >
        <Text style={[pageStyles.heading, pageStyles.grow]}>{title}</Text>
        <Ionicons
          name={expanded ? 'chevron-up' : 'chevron-down'}
          color={colors.primaryAction}
          size={18}
        />
      </Pressable>
      {expanded && children}
    </View>
  )
}

export function useRegistryRecord<T>(
  load: (signal: AbortSignal) => Promise<T>,
  refreshOnFocus = true
) {
  const [state, setState] = useState<{ data?: T; error?: string }>({})
  const [retryCount, setRetryCount] = useState(0)
  const loaded = useRef(false)
  useFocusEffect(
    useCallback(() => {
      if (!refreshOnFocus && loaded.current) return
      const controller = new AbortController()
      setState({})
      load(controller.signal)
        .then((data) => {
          if (!controller.signal.aborted) {
            loaded.current = true
            setState({ data })
          }
        })
        .catch((error) => {
          if (!controller.signal.aborted)
            setState({ error: getApiErrorMessage(error, 'Não foi possível abrir o cadastro.') })
        })
      return () => controller.abort()
    }, [load, refreshOnFocus, retryCount])
  )
  return { ...state, retry: () => setRetryCount((count) => count + 1) }
}

export function LoadingRecord({ error, retry }: { error?: string; retry: () => void }) {
  return (
    <View style={[pageStyles.screen, pageStyles.center]}>
      {error ? (
        <>
          <ErrorText text={error} />
          <RegistryButton title="Tentar novamente" secondary onPress={retry} />
        </>
      ) : (
        <ActivityIndicator color={colors.primaryAction} accessibilityLabel="Carregando cadastro" />
      )}
    </View>
  )
}
