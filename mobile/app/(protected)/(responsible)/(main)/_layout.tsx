import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { Image } from 'react-native';

import { APP_ICONS, Colors, FontFamily } from '@/constants/theme';

export default function ResponsibleMainLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        animation: 'none',
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textGray,
        tabBarLabelStyle: {
          fontFamily: FontFamily.bodyBold,
          fontSize: 12,
        },
        tabBarStyle: {
          backgroundColor: Colors.surface,
          borderTopColor: Colors.borderSubtle,
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: 'Famílias',
          headerShown: true,
          headerTitle: () => (
            <Image
              source={require('@/assets/images/logo.png')}
              style={{ width: 120, height: 38 }}
              resizeMode="contain"
              accessibilityLabel="Mereceu"
            />
          ),
          headerStyle: {
            backgroundColor: Colors.surface,
          },
          headerShadowVisible: false,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name={APP_ICONS.family} size={size} color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: 'Perfil',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name={APP_ICONS.profile} size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}