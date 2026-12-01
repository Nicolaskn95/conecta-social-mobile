import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { FamilyFormScreen } from '../screens/registry/FamilyFormScreen'
import { PersonFormScreen } from '../screens/registry/PersonFormScreen'
import { FamilyDetailScreen, PersonDetailScreen } from '../screens/registry/RegistryDetails'
import { FamilyPeopleScreen, RegistryHome } from '../screens/registry/RegistryLists'
import { colors } from '../theme/colors'
import { fontFamilies } from '../theme/typography'

export type RegistryStackParams = {
  RegistryHome: undefined
  FamilyDetail: { id: string }
  FamilyForm: { id?: string }
  FamilyPeople: { id: string; name: string }
  PersonDetail: { id: string }
  PersonForm: { id?: string; family?: { id: string; name: string } }
}

const Stack = createNativeStackNavigator<RegistryStackParams>()

export function RegistryStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerTitleStyle: { fontFamily: fontFamilies.semiBold },
        headerTintColor: colors.text,
        headerBackTitle: 'Voltar',
      }}
    >
      <Stack.Screen name="RegistryHome" component={RegistryHome} options={{ title: 'Cadastros' }} />
      <Stack.Screen
        name="FamilyDetail"
        component={FamilyDetailScreen}
        getId={({ params }) => params.id}
        options={{ title: 'Família' }}
      />
      <Stack.Screen
        name="FamilyForm"
        component={FamilyFormScreen}
        options={({ route }) => ({ title: route.params.id ? 'Editar família' : 'Nova família' })}
      />
      <Stack.Screen
        name="FamilyPeople"
        component={FamilyPeopleScreen}
        options={{ title: 'Pessoas da família' }}
      />
      <Stack.Screen
        name="PersonDetail"
        component={PersonDetailScreen}
        options={{ title: 'Pessoa' }}
      />
      <Stack.Screen
        name="PersonForm"
        component={PersonFormScreen}
        options={({ route }) => ({ title: route.params.id ? 'Editar pessoa' : 'Nova pessoa' })}
      />
    </Stack.Navigator>
  )
}
