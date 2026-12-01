import { createNativeStackNavigator } from '@react-navigation/native-stack'

import { OperationLogScreen } from '../screens/OperationLogScreen'
import { ProfileScreen } from '../screens/ProfileScreen'
import { colors } from '../theme/colors'
import { fontFamilies } from '../theme/typography'

export type ProfileStackParamList = {
  ProfileHome: undefined
  ActivityLogs: undefined
}

const Stack = createNativeStackNavigator<ProfileStackParamList>()

export function ProfileStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerTintColor: colors.text,
        headerBackTitle: 'Perfil',
        headerTitleStyle: { fontFamily: fontFamilies.semiBold },
      }}
    >
      <Stack.Screen name="ProfileHome" component={ProfileScreen} options={{ title: 'Perfil' }} />
      <Stack.Screen
        name="ActivityLogs"
        component={OperationLogScreen}
        options={{ title: 'Logs de atividades' }}
      />
    </Stack.Navigator>
  )
}
