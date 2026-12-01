import type { NavigatorScreenParams } from '@react-navigation/native'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { Ionicons } from '@expo/vector-icons'
import React from 'react'
import { Text } from 'react-native'

import { RegistryStack } from './RegistryStack'
import { DonationsStack } from './DonationsStack'
import { colors } from '../theme/colors'
import { fontFamilies } from '../theme/typography'
import { EventsStack } from './EventsStack'
import { ChartsScreen } from '../screens/ChartsScreen'
import { ProfileStack, type ProfileStackParamList } from './ProfileStack'

export type MainTabsParamList = {
  Home: undefined
  Donations: undefined
  Registry: undefined
  Events: undefined
  Profile: NavigatorScreenParams<ProfileStackParamList> | undefined
}

const Tab = createBottomTabNavigator<MainTabsParamList>()

function TabLabel({ label, focused }: { label: string; focused: boolean }) {
  return (
    <Text
      style={{
        fontFamily: fontFamilies.semiBold,
        fontSize: 12,
        color: focused ? colors.primary : colors.mutedText,
      }}
    >
      {label}
    </Text>
  )
}

export function MainTabs() {
  return (
    <Tab.Navigator
      initialRouteName="Home"
      screenOptions={{
        lazy: true,
        headerTitleStyle: { fontFamily: fontFamilies.semiBold },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.mutedText,
        tabBarStyle: { backgroundColor: colors.header_sidebar_color },
      }}
    >
      <Tab.Screen
        name="Home"
        component={ChartsScreen}
        options={{
          title: 'Início',
          tabBarIcon: ({ color, size }) => <Ionicons name="home" size={size} color={color} />,
          tabBarLabel: ({ focused }) => <TabLabel label="Início" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="Donations"
        component={DonationsStack}
        options={{
          title: 'Doações',
          headerShown: false,
          tabBarIcon: ({ color, size }) => <Ionicons name="gift" size={size} color={color} />,
          tabBarLabel: ({ focused }) => <TabLabel label="Doações" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="Events"
        component={EventsStack}
        options={{
          title: 'Eventos',
          headerShown: false,
          tabBarIcon: ({ color, size }) => <Ionicons name="calendar" size={size} color={color} />,
          tabBarLabel: ({ focused }) => <TabLabel label="Eventos" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="Registry"
        component={RegistryStack}
        options={{
          title: 'Cadastros',
          headerShown: false,
          tabBarIcon: ({ color, size }) => <Ionicons name="people" size={size} color={color} />,
          tabBarLabel: ({ focused }) => <TabLabel label="Cadastros" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileStack}
        options={{
          title: 'Perfil',
          headerShown: false,
          tabBarIcon: ({ color, size }) => <Ionicons name="person" size={size} color={color} />,
          tabBarLabel: ({ focused }) => <TabLabel label="Perfil" focused={focused} />,
        }}
      />
    </Tab.Navigator>
  )
}
