import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useCallback, useRef, useState } from 'react'
import { Text, View } from 'react-native'
import type { RegistryStackParams } from '../../navigation/RegistryStack'
import { getApiErrorMessage } from '../../services/apiError'
import { getFamily } from '../../services/familyService'
import {
  getPerson,
  savePerson,
  updatePerson,
  type Person,
  type PersonInput,
} from '../../services/personService'
import { BirthDatePicker, validBirthDate } from './BirthDatePicker'
import { dateLabel } from './RegistryDetails'
import { FamilyPicker, RegistryListRow } from './RegistryLists'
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

type ScreenProps = NativeStackScreenProps<RegistryStackParams, 'PersonForm'>
type FamilyChoice = { id: string; name: string }
const genders = ['Masculino', 'Feminino', 'Outro', 'Prefiro não informar']
type Field =
  | 'family'
  | 'name'
  | 'surname'
  | 'birth'
  | 'gender'
  | 'disability'
  | 'details'
  | 'cpf'
  | 'email'
  | 'save'

export function PersonFormScreen({ navigation, route }: ScreenProps) {
  const { id, family: preselected } = route.params
  const load = useCallback(
    async (signal: AbortSignal) => {
      if (!id) return null
      const person = await getPerson(id, signal)
      const family = person.family ?? (await getFamily(person.id_family, signal))
      return { person, family }
    },
    [id]
  )
  const record = useRegistryRecord(load, false)
  if (id && !record.data) return <LoadingRecord {...record} />
  return (
    <PersonForm
      key={id || 'new'}
      person={record.data?.person}
      initialFamily={record.data?.family ?? preselected}
      navigation={navigation}
    />
  )
}

function PersonForm({
  person,
  initialFamily,
  navigation,
}: {
  person?: Person
  initialFamily?: FamilyChoice
  navigation: ScreenProps['navigation']
}) {
  const id = person?.id
  const [name, setName] = useState(person?.name ?? '')
  const [surname, setSurname] = useState(person?.surname ?? '')
  const [birth, setBirth] = useState(person?.birth_date.slice(0, 10) ?? '')
  const [gender, setGender] = useState(person?.gender ?? '')
  const [disability, setDisability] = useState<boolean | undefined>(person?.has_disability)
  const [details, setDetails] = useState(person?.disability_details ?? '')
  const [cpf, setCpf] = useState(person?.cpf ?? '')
  const [rg, setRg] = useState(person?.rg ?? '')
  const [phone, setPhone] = useState(person?.phone ?? '')
  const [email, setEmail] = useState(person?.email ?? '')
  const [family, setFamily] = useState(initialFamily)
  const [picker, setPicker] = useState<'family' | 'birth' | null>(null)
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
  const [saving, setSaving] = useState(false)
  const posting = useRef(false)

  function clear(field: Field) {
    setErrors((current) => ({ ...current, [field]: undefined, save: undefined }))
  }

  async function submit() {
    if (posting.current) return
    const next: typeof errors = {}
    if (!family) next.family = 'Selecione uma família.'
    if (!name.trim()) next.name = 'Preencha o nome.'
    if (!surname.trim()) next.surname = 'Preencha o sobrenome.'
    if (!validBirthDate(birth) && birth !== person?.birth_date.slice(0, 10))
      next.birth = 'Selecione uma data de nascimento válida.'
    if (!gender.trim()) next.gender = 'Selecione uma opção.'
    if (disability === undefined) next.disability = 'Selecione Sim ou Não.'
    if (disability && !details.trim()) next.details = 'Preencha os detalhes da deficiência.'
    const cpfDigits = cpf.replace(/\D/g, '')
    if (cpfDigits && cpfDigits.length !== 11 && cpf !== person?.cpf)
      next.cpf = 'Informe um CPF com 11 dígitos.'
    const contactEmail = email.trim()
    if (
      contactEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail) &&
      contactEmail !== person?.email
    ) {
      next.email = 'Informe um e-mail válido.'
    }

    if (Object.keys(next).length || !family || disability === undefined) {
      setErrors({ ...next, save: 'Confira os campos marcados no formulário.' })
      return
    }
    const input: PersonInput = {
      id_family: family.id,
      name: name.trim(),
      surname: surname.trim(),
      birth_date: birth,
      gender: gender.trim(),
      has_disability: disability,
    }
    if (disability || id) input.disability_details = disability ? details.trim() : null
    if (cpfDigits || id) input.cpf = cpfDigits || null
    if (rg.trim() || id) input.rg = rg.trim() || null
    if (phone.trim() || id) input.phone = phone.trim() || null
    if (contactEmail || id) input.email = contactEmail || null

    posting.current = true
    setSaving(true)
    setErrors({})
    try {
      const { id_family, ...fields } = input
      const saved = id
        ? await updatePerson(id, id_family === person?.id_family ? fields : input)
        : await savePerson(input)
      if (!navigation.isFocused()) return
      if (id) navigation.goBack()
      else navigation.replace('PersonDetail', { id: saved.id })
    } catch (error) {
      setErrors({ save: getApiErrorMessage(error, 'Não foi possível salvar a pessoa.') })
    } finally {
      posting.current = false
      setSaving(false)
    }
  }

  return (
    <FormPage>
      <View style={pageStyles.card}>
        <Text style={pageStyles.heading}>Família vinculada</Text>
        {family ? (
          <RegistryListRow
            title={family.name}
            subtitle="Toque para escolher outra família"
            onPress={() => {
              if (!saving) setPicker('family')
            }}
          />
        ) : (
          <RegistryButton
            title="Escolher família"
            icon="people-outline"
            secondary
            disabled={saving}
            onPress={() => setPicker('family')}
          />
        )}
        {errors.family && <ErrorText text={errors.family} />}
      </View>
      <View style={pageStyles.card}>
        <Text accessibilityRole="header" style={pageStyles.heading}>
          Dados pessoais
        </Text>
        <Input
          label="Nome"
          value={name}
          onChangeText={(text) => {
            setName(text)
            clear('name')
          }}
          autoCapitalize="words"
          maxLength={30}
          error={errors.name}
          editable={!saving}
        />
        <Input
          label="Sobrenome"
          value={surname}
          onChangeText={(text) => {
            setSurname(text)
            clear('surname')
          }}
          autoCapitalize="words"
          maxLength={60}
          error={errors.surname}
          editable={!saving}
        />
        <Text style={pageStyles.heading}>Data de nascimento</Text>
        <RegistryButton
          title={birth ? dateLabel(birth) : 'Selecionar data de nascimento'}
          secondary
          icon="calendar-outline"
          disabled={saving}
          onPress={() => setPicker('birth')}
        />
        {errors.birth && <ErrorText text={errors.birth} />}
        <Text style={pageStyles.heading}>Gênero</Text>
        <View style={pageStyles.wrap}>
          {(person?.gender && !genders.includes(person.gender)
            ? [...genders, person.gender]
            : genders
          ).map((value) => (
            <Choice
              title={value}
              key={value}
              selected={gender === value}
              onPress={() => {
                setGender(value)
                clear('gender')
              }}
            />
          ))}
        </View>
        {errors.gender && <ErrorText text={errors.gender} />}
        <Text style={pageStyles.heading}>Possui deficiência?</Text>
        <View style={pageStyles.wrap}>
          {[true, false].map((value) => (
            <Choice
              title={value ? 'Sim' : 'Não'}
              key={String(value)}
              selected={disability === value}
              onPress={() => {
                setDisability(value)
                clear('disability')
              }}
            />
          ))}
        </View>
        {errors.disability && <ErrorText text={errors.disability} />}
        {disability && (
          <Input
            label="Detalhes da deficiência"
            value={details}
            editable={!saving}
            onChangeText={(text) => {
              setDetails(text)
              clear('details')
            }}
            maxLength={90}
            error={errors.details}
          />
        )}
      </View>
      <OptionalSection
        title="Contato e documentos (opcional)"
        forceOpen={Boolean(errors.cpf || errors.email)}
      >
        <Input
          label="Telefone"
          value={phone}
          onChangeText={setPhone}
          maxLength={15}
          keyboardType="phone-pad"
          editable={!saving}
        />
        <Input
          label="E-mail"
          value={email}
          onChangeText={(text) => {
            setEmail(text)
            clear('email')
          }}
          maxLength={60}
          autoCapitalize="none"
          keyboardType="email-address"
          error={errors.email}
          editable={!saving}
        />
        <Input
          label="CPF"
          value={cpf}
          onChangeText={(text) => {
            setCpf(text.replace(/\D/g, ''))
            clear('cpf')
          }}
          maxLength={11}
          keyboardType="number-pad"
          error={errors.cpf}
          editable={!saving}
        />
        <Input label="RG" value={rg} onChangeText={setRg} maxLength={15} editable={!saving} />
      </OptionalSection>
      {errors.save && (
        <View style={pageStyles.alertBox}>
          <ErrorText text={errors.save} />
        </View>
      )}
      <RegistryButton
        title={saving ? 'Salvando…' : 'Salvar pessoa'}
        onPress={submit}
        disabled={saving}
      />
      {picker === 'family' && (
        <FamilyPicker
          onClose={() => setPicker(null)}
          onSelect={(item) => {
            setFamily(item)
            clear('family')
            setPicker(null)
          }}
        />
      )}
      {picker === 'birth' && (
        <BirthDatePicker
          value={birth}
          onClose={() => setPicker(null)}
          onSelect={(value) => {
            setBirth(value)
            clear('birth')
            setPicker(null)
          }}
        />
      )}
    </FormPage>
  )
}
