import { Ionicons } from '@expo/vector-icons';
import { router, Tabs, useGlobalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable } from 'react-native';

import { Colors } from '@/constants/colors';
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

    loadFamilyName();

    return () => {
      isMounted = false;
    };
  }, [familyId]);

  function handleBackToHome() {
    router.replace('/(protected)/(child)/(main)/home');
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
              color={color}
              size={size}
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
              name="checkbox-outline"
              color={color}
              size={size}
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
              name="bag-outline"
              color={color}
              size={size}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="approvals"
        options={{
          title: 'Aprovações',
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="checkmark-circle-outline"
              color={color}
              size={size}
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
              color={color}
              size={size}
            />
          ),
        }}
      />
    </Tabs>
  );
}