import { Ionicons } from '@expo/vector-icons';
import { router, Tabs, useGlobalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable } from 'react-native';

import { Colors } from '@/constants/colors';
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

    loadFamilyName();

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
        headerShown: true,
        headerTitle: familyName,
        headerTitleAlign: 'left',
        headerStyle: {
          backgroundColor: '#FFFFFF',
        },
        headerShadowVisible: true,
        headerTintColor: Colors.textDark,
        headerLeft: () => (
          <Pressable
            onPress={handleBackToHome}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Voltar para a página inicial"
            style={{ marginLeft: 16, marginRight: 12 }}
          >
            <Ionicons
              name="arrow-back"
              size={24}
              color={Colors.textDark}
            />
          </Pressable>
        ),
        tabBarActiveTintColor: '#004AC6',
        tabBarInactiveTintColor: '#737686',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: '#C3C6D7',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Início',
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="home-outline"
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
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="checkmark-circle-outline"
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
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="storefront-outline"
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
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="clipboard-outline"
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
        name="manage-family"
        options={{
          href: null,
          headerLeft: () => (
            <Pressable
              onPress={() =>
                router.replace({
                  pathname:
                    '/(protected)/(responsible)/family/[familyId]/family',
                  params: { familyId },
                })
              }
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Voltar para a família"
              style={{ marginLeft: 16, marginRight: 12 }}
            >
              <Ionicons
                name="arrow-back"
                size={24}
                color={Colors.textDark}
              />
            </Pressable>
          ),
        }}
      />
    </Tabs>
  );
}
