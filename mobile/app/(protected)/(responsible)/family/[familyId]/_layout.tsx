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

export default function ResponsibleFamilyLayout() {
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

  function handleBackToHome() {
    router.replace('/(protected)/(responsible)/(main)/home');
  }

  return (
    <Tabs
      screenOptions={{
        animation: 'none',
        headerShown: true,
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
            onPress={handleBackToHome}
            accessibilityRole="button"
            accessibilityLabel="Voltar para a página inicial"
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
          fontFamily: FontFamily.bodySemiBold,
          fontSize: 11,
        },
        tabBarStyle: {
          backgroundColor: Colors.surface,
          borderTopColor: Colors.border,
          minHeight: 62,
          paddingTop: Spacing.xxs,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Início',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              name={focused ? APP_ICONS.homeActive : APP_ICONS.home}
              size={size}
              color={color}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="tasks"
        options={{
          title: 'Tarefas',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              name={focused ? APP_ICONS.tasksActive : APP_ICONS.tasks}
              size={size}
              color={color}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="store"
        options={{
          title: 'Loja',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              name={focused ? APP_ICONS.storeActive : APP_ICONS.store}
              size={size}
              color={color}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="review"
        options={{
          title: 'Revisão',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              name={focused ? APP_ICONS.reviewActive : APP_ICONS.review}
              size={size}
              color={color}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="history"
        options={{
          title: 'Histórico',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              name={focused ? APP_ICONS.historyActive : APP_ICONS.history}
              size={size}
              color={color}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="family"
        options={{
          title: 'Família',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              name={focused ? APP_ICONS.familyActive : APP_ICONS.family}
              size={size}
              color={color}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="manage-family"
        options={{
          href: null,
          headerTitle: 'Gerenciar família',
          headerLeft: () => (
            <Pressable
              onPress={() =>
                router.replace({
                  pathname:
                    '/(protected)/(responsible)/family/[familyId]/family',
                  params: { familyId },
                })
              }
              accessibilityRole="button"
              accessibilityLabel="Voltar para a família"
              style={styles.backButton}
            >
              <Ionicons
                name={APP_ICONS.back}
                size={IconSize.md}
                color={Colors.textDark}
              />
            </Pressable>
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
