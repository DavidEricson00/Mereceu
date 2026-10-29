import { Redirect, Stack } from 'expo-router';

import { AUTH_ROLES } from '@/constants/auth';
import { useAuth } from '@/context/AuthContext';

export default function ResponsibleLayout() {
  const { session } = useAuth();

  if (session?.role !== AUTH_ROLES.RESPONSIBLE) {
    return <Redirect href="/(protected)/(child)/home" />;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    />
  );
}