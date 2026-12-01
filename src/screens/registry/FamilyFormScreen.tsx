import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Text, View } from 'react-native'
import type { RegistryStackParams } from '../../navigation/RegistryStack'
import { getApiErrorMessage } from '../../services/apiError'
import { getFamily, saveFamily } from '../../services/familyService'
import type { DeliveryPreference, FamilyInput, IFamily } from '../../types/family'
import {
  Choice,
  ErrorText,
  FormPage,
  Input,
  LoadingRecord,
  OptionalSection,
  pageStyles,
  RegistryButton,
  useRegistryRecord,
} from './RegistryUi'

type ScreenProps = NativeStackScreenProps<RegistryStackParams, 'FamilyForm'>

const fields = [
  ['name', 'Nome da família', 60],
  ['cep', 'CEP', 9],
  ['street', 'Rua', 60],
  ['number', 'Número', 20],
  ['neighborhood', 'Bairro', 60],
  ['city', 'Cidade', 30],
  ['state', 'Estado (UF)', 20],
] as const
type RequiredField = (typeof fields)[number][0]
type Address = Partial<Record<'street' | 'neighborhood' | 'city' | 'state', string>>

export function FamilyFormScreen({ navigation, route }: ScreenProps) {
  const { id } = route.params
  const load = useCallback(
    (signal: AbortSignal) => (id ? getFamily(id, signal) : Promise.resolve(null)),
    [id]
  )
  const record = useRegistryRecord(load, false)
  if (id && !record.data) return <LoadingRecord {...record} />
  return <FamilyForm key={id || 'new'} family={record.data ?? undefined} navigation={navigation} />
}

function FamilyForm({
  family,
  navigation,
}: {
  family?: IFamily
  navigation: ScreenProps['navigation']
}) {
  const id = family?.id
  const [values, setValues] = useState<Record<RequiredField, string>>(
    () =>
      Object.fromEntries(fields.map(([key]) => [key, family?.[key] ?? ''])) as Record<
        RequiredField,
        string
      >
  )
  const [income, setIncome] = useState(
    family?.monthly_income_cents != null
      ? (family.monthly_income_cents / 100).toFixed(2).replace('.', ',')
      : ''
  )
  const [housing, setHousing] = useState(family?.housing_description ?? '')
  const [mode, setMode] = useState<DeliveryPreference | null>(
    family?.preferred_delivery_mode ?? null
  )
  const [errors, setErrors] = useState<Partial<Record<RequiredField | 'income' | 'save', string>>>(
    {}
  )
  const [saving, setSaving] = useState(false)
  const [cepLoading, setCepLoading] = useState(false)
  const [cepError, setCepError] = useState('')
  const posting = useRef(false)
  const lookup = useRef<AbortController | null>(null)

  useEffect(() => () => lookup.current?.abort(), [])

  function update(key: RequiredField, text: string) {
    if (key === 'cep') {
      lookup.current?.abort()
      lookup.current = null
      setCepLoading(false)
      setCepError('')
    }
    setValues((current) => ({ ...current, [key]: text }))
    setErrors((current) => ({ ...current, [key]: undefined, save: undefined }))
  }

  async function lookupCep() {
    const cep = values.cep.replace(/\D/g, '')
    if (cep.length !== 8) {
      setErrors((current) => ({ ...current, cep: 'Informe um CEP com 8 dígitos.' }))
      return
    }
    const controller = new AbortController()
    lookup.current?.abort()
    lookup.current = controller
    setCepLoading(true)
    setCepError('')
    const timer = setTimeout(() => controller.abort(), 8000)
    try {
      const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`, {
        signal: controller.signal,
      })
      if (!response.ok) throw new Error('CEP indisponível')
      const data: {
        erro?: unknown
        logradouro?: string
        bairro?: string
        localidade?: string
        uf?: string
      } = await response.json()
      if (data.erro) throw new Error('CEP não encontrado')
      if (lookup.current !== controller || controller.signal.aborted) return
      const address: Address = {
        street: data.logradouro,
        neighborhood: data.bairro,
        city: data.localidade,
        state: data.uf,
      }
      setValues((current) => {
        const next = { ...current }
        for (const key of Object.keys(address) as (keyof Address)[]) {
          const value = address[key]
          if (value && current[key] === values[key]) next[key] = value
        }
        return next
      })
      setErrors({})
    } catch {
      if (lookup.current === controller)
        setCepError('Não foi possível localizar o CEP. Preencha o endereço manualmente.')
    } finally {
      clearTimeout(timer)
      if (lookup.current === controller) {
        lookup.current = null
        setCepLoading(false)
      }
    }
  }

  async function submit() {
    if (posting.current) return
    const input: FamilyInput = { ...values }
    for (const [key] of fields) input[key] = values[key].trim()
    const nextErrors: typeof errors = {}
    for (const [key, label] of fields) {
      if (!input[key]) nextErrors[key] = `Preencha o campo ${label.toLowerCase()}.`
    }
    if (!/^\d{5}-?\d{3}$/.test(input.cep) && input.cep !== family?.cep) {
      nextErrors.cep = 'Informe um CEP com 8 dígitos.'
    }
    const text = income.trim()
    const cents = Math.round(Number(text.replace(',', '.')) * 100)
    if (text && (!/^\d+(?:[,.]\d{1,2})?$/.test(text) || cents > 2147483647)) {
      nextErrors.income = 'Informe um valor válido em reais.'
    }
    if (Object.keys(nextErrors).length) {
      setErrors({ ...nextErrors, save: 'Confira os campos marcados no formulário.' })
      return
    }

    if (text || id) input.monthly_income_cents = text ? cents : null
    if (housing.trim() || id) input.housing_description = housing.trim() || null
    if (mode || id) input.preferred_delivery_mode = mode
    posting.current = true
    setSaving(true)
    setErrors({})
    try {
      const saved = await saveFamily(input, id)
      if (!navigation.isFocused()) return
      if (id) navigation.goBack()
      else navigation.replace('FamilyDetail', { id: saved.id })
    } catch (error) {
      setErrors({ save: getApiErrorMessage(error, 'Não foi possível salvar a família.') })
    } finally {
      posting.current = false
      setSaving(false)
    }
  }

  return (
    <FormPage>
      <View style={pageStyles.card}>
        <Text accessibilityRole="header" style={pageStyles.heading}>
          Identificação e endereço
        </Text>
        {fields.map(([key, label, maxLength]) => (
          <View key={key} style={{ gap: 6 }}>
            <Input
              label={label}
              value={values[key]}
              maxLength={maxLength}
              error={errors[key]}
              editable={!saving}
              keyboardType={key === 'cep' ? 'number-pad' : 'default'}
              autoCapitalize={key === 'state' ? 'characters' : 'words'}
              onChangeText={(text) =>
                update(key, key === 'cep' ? text.replace(/[^\d-]/g, '') : text)
              }
            />
            {key === 'cep' && (
              <>
                <RegistryButton
                  title={cepLoading ? 'Buscando CEP…' : 'Buscar endereço pelo CEP'}
                  onPress={lookupCep}
                  disabled={cepLoading || saving}
                  secondary
                  icon="search-outline"
                />
                {cepError && <ErrorText text={cepError} />}
              </>
            )}
          </View>
        ))}
      </View>
      <OptionalSection title="Informações adicionais (opcional)" forceOpen={Boolean(errors.income)}>
        <Input
          label="Renda mensal familiar aproximada (R$)"
          value={income}
          onChangeText={(text) => {
            setIncome(text)
            setErrors((current) => ({ ...current, income: undefined, save: undefined }))
          }}
          maxLength={13}
          keyboardType="decimal-pad"
          placeholder="0,00"
          error={errors.income}
          editable={!saving}
        />
        <Input
          label="Descrição da moradia"
          value={housing}
          onChangeText={setHousing}
          maxLength={250}
          multiline
          editable={!saving}
        />
        <Text style={pageStyles.heading}>Preferência de recebimento</Text>
        <View style={pageStyles.wrap}>
          <Choice title="Não informada" selected={mode === null} onPress={() => setMode(null)} />
          <Choice title="Retirada" selected={mode === 'PICKUP'} onPress={() => setMode('PICKUP')} />
          <Choice
            title="Entrega"
            selected={mode === 'DELIVERY'}
            onPress={() => setMode('DELIVERY')}
          />
        </View>
      </OptionalSection>
      {errors.save && (
        <View style={pageStyles.alertBox}>
          <ErrorText text={errors.save} />
        </View>
      )}
      <RegistryButton
        title={saving ? 'Salvando…' : 'Salvar família'}
        onPress={submit}
        disabled={saving || cepLoading}
      />
    </FormPage>
  )
}
