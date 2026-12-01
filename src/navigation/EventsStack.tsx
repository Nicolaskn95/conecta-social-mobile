import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { EventDetailScreen } from '../screens/EventDetailScreen'
import { EventsListScreen } from '../screens/EventsListScreen'
import { colors } from '../theme/colors'
import { fontFamilies } from '../theme/typography'

export type EventsStackParams = {
  EventsHome: undefined
  EventDetail: { id: string }
}

const Stack = createNativeStackNavigator<EventsStackParams>()

export function EventsStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerTitleStyle: { fontFamily: fontFamilies.semiBold },
        headerTintColor: colors.text,
        headerBackTitle: 'Eventos',
      }}
    >
      <Stack.Screen name="EventsHome" component={EventsListScreen} options={{ title: 'Eventos' }} />
      <Stack.Screen
        name="EventDetail"
        component={EventDetailScreen}
        options={{ title: 'Detalhe do evento' }}
      />
    </Stack.Navigator>
  )
}
