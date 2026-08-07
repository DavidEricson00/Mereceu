import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

import { useColorScheme } from '@/hooks/use-color-scheme';

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="welcome" />

        {/* Tabs do app */}
        <Stack.Screen name="(tabs)" />

        {/* Autenticação */}
        <Stack.Screen name="auth/select-login" />
        <Stack.Screen name="auth/login" />
        <Stack.Screen name="auth/family-login" />
        <Stack.Screen name="auth/register" />
      </Stack>

      <StatusBar style="auto" />
    </ThemeProvider>
  );
}