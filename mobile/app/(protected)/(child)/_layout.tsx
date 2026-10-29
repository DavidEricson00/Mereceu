import { Redirect, Stack } from 'expo-router';

import { AUTH_ROLES } from '@/constants/auth';
import { useAuth } from '@/context/AuthContext';

export default function ChildLayout() {
  const { session } = useAuth();

  if (session?.role !== AUTH_ROLES.CHILD) {
    return (
  <Redirect href="/(protected)/(responsible)/(main)/home" />
  );
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}