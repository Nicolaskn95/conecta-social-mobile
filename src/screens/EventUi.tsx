import { Ionicons } from '@expo/vector-icons'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { colors } from '../theme/colors'
import { fontFamilies } from '../theme/typography'
import type { IEvent } from '../types/event'
import { eventSituation } from '../utils/eventPresentation'

export const eventStyles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F3F7FA' },
  content: { padding: 16, paddingBottom: 38, gap: 20 },
  section: { gap: 10 },
  card: {
    padding: 15,
    borderRadius: 14,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: '#DCE5EC',
    gap: 10,
  },
  heading: { color: colors.text, fontSize: 18, fontFamily: fontFamilies.bold },
  title: { color: colors.text, fontSize: 22, fontFamily: fontFamilies.bold },
  item: { color: colors.text, fontSize: 16, fontFamily: fontFamilies.semiBold, flexShrink: 1 },
  body: { color: colors.mutedText, fontSize: 14, lineHeight: 21, fontFamily: fontFamilies.regular },
  error: { color: colors.danger, fontSize: 14, fontFamily: fontFamilies.semiBold },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  grow: { flex: 1 },
  button: {
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 9,
    backgroundColor: '#EAF3F8',
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  buttonText: {
    color: colors.primaryAction,
    fontFamily: fontFamilies.semiBold,
    fontSize: 14,
    flexShrink: 1,
  },
  disabled: { opacity: 0.5 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 20 },
})

const badgeStyles = StyleSheet.create({
  badge: { alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 7 },
  text: { fontFamily: fontFamilies.semiBold, fontSize: 12 },
  scheduled: { backgroundColor: '#E6F1F8', color: '#225775' },
  pending: { backgroundColor: '#FFF1D9', color: '#6B4511' },
  completed: { backgroundColor: '#E6F3E9', color: '#245C36' },
  canceled: { backgroundColor: '#F8EAEC', color: '#832D3C' },
})

export function EventBadge({ event, today }: { event: IEvent; today: Date }) {
  const situation = eventSituation(event, today)
  const { backgroundColor, color } = badgeStyles[situation.tone]
  return (
    <View style={[badgeStyles.badge, { backgroundColor }]}>
      <Text style={[badgeStyles.text, { color }]}>{situation.label}</Text>
    </View>
  )
}

export function EventButton({
  text,
  onPress,
  icon,
  disabled,
}: {
  text: string
  onPress: () => void
  icon?: keyof typeof Ionicons.glyphMap
  disabled?: boolean
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={text}
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [eventStyles.button, (disabled || pressed) && eventStyles.disabled]}
    >
      {icon && <Ionicons name={icon} size={18} color={colors.primaryAction} />}
      <Text style={eventStyles.buttonText}>{text}</Text>
    </Pressable>
  )
}
