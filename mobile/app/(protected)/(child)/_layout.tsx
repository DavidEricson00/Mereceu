
import { Ionicons } from '@expo/vector-icons';
import { Redirect, Tabs } from 'expo-router';

import { AUTH_ROLES } from '@/constants/auth';
import { useAuth } from '@/context/AuthContext';

export default function ChildLayout() {
  const { session } = useAuth();

  if (session?.role !== AUTH_ROLES.CHILD) {
    return <Redirect href="/(protected)/(responsible)/home" />;
  }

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
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="people-outline" size={size} color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: 'Perfil',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person-outline" size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
