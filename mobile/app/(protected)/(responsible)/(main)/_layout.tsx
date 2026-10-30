import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { Image } from 'react-native';

export default function ResponsibleMainLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#004AC6',
        tabBarInactiveTintColor: '#737686',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: '#C3C6D7',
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
              style={{
                width: 120,
                height: 40,
              }}
              resizeMode="contain"
            />
          ),
          headerStyle: {
            backgroundColor: '#FFFFFF',
          },
          headerShadowVisible: true,
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="people-outline"
              size={size}
              color={color}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: 'Perfil',
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="person-outline"
              size={size}
              color={color}
            />
          ),
        }}
      />
    </Tabs>
  );
}