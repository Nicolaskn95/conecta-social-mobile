import axios from 'axios'
import { useEffect, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import {
  getRecommendationExplanation,
  suggestionDetails,
  type RecommendationExplanation as Explanation,
  type RecommendationMode,
  type Suggestion,
} from '../services/recommendations'
import { colors } from '../theme/colors'
import { fontFamilies } from '../theme/typography'

export function RecommendationExplanation({
  donationId,
  item,
  mode,
  onRefresh,
}: {
  donationId: string
  item: Suggestion
  mode: RecommendationMode
  onRefresh: () => void
}) {
  const [open, setOpen] = useState(false)
  const [result, setResult] = useState<{
    data?: Explanation
    outdated?: boolean
    failed?: boolean
  }>()
  const needId = item.id_need

  useEffect(() => {
    if (!open) return
    let active = true
    setResult(undefined)
    getRecommendationExplanation(donationId, needId, mode)
      .then((data) => {
        if (active) setResult({ data })
      })
      .catch((error) => {
        if (active)
          setResult(
            axios.isAxiosError(error) && error.response?.status === 404
              ? { outdated: true }
              : { failed: true }
          )
      })
    return () => {
      active = false
    }
  }, [donationId, mode, needId, open])

  const [reason, ...checks] = suggestionDetails(item)
  const explanation = result?.data ?? { reason, checks, source: 'rules' as const }

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={styles.toggle}
        onPress={() => {
          setResult(undefined)
          setOpen((value) => !value)
        }}
      >
        <Text style={styles.link}>Por que apareceu?</Text>
      </Pressable>
      {open && (
        <View style={styles.panel}>
          {!result ? (
            <Text accessibilityLiveRegion="polite" style={styles.text}>
              Consultando explicação…
            </Text>
          ) : result.outdated ? (
            <>
              <Text accessibilityRole="alert" style={styles.text}>
                Esta sugestão mudou.
              </Text>
              <Pressable
                accessibilityRole="button"
                style={styles.toggle}
                onPress={() => {
                  setOpen(false)
                  onRefresh()
                }}
              >
                <Text style={styles.link}>Atualizar sugestões</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text style={styles.heading}>Por que foi sugerido</Text>
              <Text style={styles.text}>{explanation.reason}</Text>
              {explanation.checks.length > 0 && (
                <>
                  <Text style={styles.heading}>O que conferir</Text>
                  {explanation.checks.map((check) => (
                    <Text key={check} style={styles.text}>
                      {check}
                    </Text>
                  ))}
                </>
              )}
              <Text style={styles.source}>
                {explanation.source === 'generated'
                  ? 'Explicação com IA baseada nos dados da sugestão.'
                  : 'Explicação baseada nas regras da sugestão.'}
              </Text>
            </>
          )}
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  toggle: { minHeight: 44, justifyContent: 'center' },
  link: {
    color: colors.primaryAction,
    fontFamily: fontFamilies.semiBold,
    textDecorationLine: 'underline',
    fontSize: 14,
  },
  panel: { backgroundColor: '#F3F7FA', gap: 6, padding: 10, borderRadius: 8 },
  heading: { color: colors.text, fontFamily: fontFamilies.semiBold, fontSize: 13 },
  text: { color: colors.text, fontFamily: fontFamilies.regular, fontSize: 13, lineHeight: 19 },
  source: { color: colors.mutedText, fontFamily: fontFamilies.regular, fontSize: 12 },
})
