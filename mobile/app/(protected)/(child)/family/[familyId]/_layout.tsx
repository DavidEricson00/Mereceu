import { Ionicons } from '@expo/vector-icons';
import { router, Tabs, useGlobalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import {
  APP_ICONS,
  Colors,
  FontFamily,
  IconSize,
  Spacing,
  TouchTarget,
} from '@/constants/theme';
import { getFamilyById } from '@/services/familyService';

export default function ChildFamilyLayout() {
  const { familyId } = useGlobalSearchParams<{ familyId: string }>();
  const [familyName, setFamilyName] = useState('Família');

  useEffect(() => {
    if (!familyId) {
      return;
    }

    let isMounted = true;

    async function loadFamilyName() {
      try {
        const family = await getFamilyById(familyId);

        if (isMounted) {
          setFamilyName(family.name);
        }
      } catch {
        // As próprias telas tratam erros ao carregar a família.
      }
    }

    void loadFamilyName();

    return () => {
      isMounted = false;
    };
  }, [familyId]);

  return (
    <Tabs
      screenOptions={{
        headerShown: true,
        animation: 'none',
        headerTitle: familyName,
        headerTitleAlign: 'left',
        headerTitleStyle: {
          fontFamily: FontFamily.displaySemiBold,
          fontSize: 20,
          color: Colors.textDark,
        },
        headerStyle: {
          backgroundColor: Colors.surface,
        },
        headerShadowVisible: false,
        headerTintColor: Colors.textDark,
        headerLeft: () => (
          <Pressable
            onPress={() => router.replace('/(protected)/(child)/(main)/home')}
            accessibilityRole="button"
            accessibilityLabel="Voltar para suas famílias"
            style={styles.backButton}
          >
            <Ionicons
              name={APP_ICONS.back}
              size={IconSize.md}
              color={Colors.textDark}
            />
          </Pressable>
        ),
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textGray,
        tabBarLabelStyle: {
          fontFamily: FontFamily.bodyBold,
          fontSize: 11,
        },
        tabBarStyle: {
          backgroundColor: Colors.surface,
          borderTopColor: Colors.borderSubtle,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Início',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name={APP_ICONS.home} color={color} size={size} />
          ),
        }}
      />

      <Tabs.Screen
        name="tasks"
        options={{
          title: 'Tarefas',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name={APP_ICONS.tasks} color={color} size={size} />
          ),
        }}
      />

      <Tabs.Screen
        name="store"
        options={{
          title: 'Loja',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name={APP_ICONS.store} color={color} size={size} />
          ),
        }}
      />

      <Tabs.Screen
        name="approvals"
        options={{
          title: 'Envios',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name={APP_ICONS.review} color={color} size={size} />
          ),
        }}
      />

      <Tabs.Screen
        name="history"
        options={{
          title: 'Histórico',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name={APP_ICONS.history} color={color} size={size} />
          ),
        }}
      />

      <Tabs.Screen
        name="family"
        options={{
          title: 'Família',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name={APP_ICONS.family} color={color} size={size} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  backButton: {
    minWidth: TouchTarget.min,
    minHeight: TouchTarget.min,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: Spacing.xs,
  },
});
