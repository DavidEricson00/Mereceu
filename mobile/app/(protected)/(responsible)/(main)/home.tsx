import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { CreateFamilyModal } from '@/components/CreateFamilyModal';
import { FamilyCard } from '@/components/FamilyCard';
import { JoinFamilyModal } from '@/components/JoinFamilyModal';
import ScreenScrollView from '@/components/Screen';
import { Colors } from '@/constants/colors';
import { useResponsibleSession } from '@/hooks/use-responsible-session';
import type {
  FamilySummary,
  FamilySummaryAdmin,
} from '@/schemas/family/family-response.schema';
import { getFamilies } from '@/services/familyService';

export default function ResponsibleHomeScreen() {
  const { session, signOut } = useResponsibleSession();

  const [families, setFamilies] = useState<
    (FamilySummary | FamilySummaryAdmin)[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateModalVisible, setIsCreateModalVisible] =
    useState(false);
  const [isJoinModalVisible, setIsJoinModalVisible] =
    useState(false);

  useFocusEffect(
    useCallback(() => {
      loadFamilies();
    }, []),
  );

  async function loadFamilies() {
    try {
      setIsLoading(true);

      const result = await getFamilies();
      setFamilies(result);
    } catch (error) {
      Alert.alert(
        'Erro',
        error instanceof Error
          ? error.message
          : 'Não foi possível carregar suas famílias.',
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSignOut() {
    Alert.alert(
      'Sair',
      'Deseja realmente sair da sua conta?',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Sair',
          style: 'destructive',
          onPress: async () => {
            await signOut();
            router.replace('/welcome');
          },
        },
      ],
    );
  }

  return (
    <ScreenScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
    >
      <Text style={styles.greeting}>
        Olá, {session.user.name} 👋
      </Text>

      <Text style={styles.subtitle}>Suas famílias</Text>

      <View style={styles.familyList}>
        {isLoading ? (
          <ActivityIndicator
            size="large"
            color={Colors.primary}
          />
        ) : families.length === 0 ? (
          <Text style={styles.emptyText}>
            Você ainda não está vinculado a nenhuma família.
          </Text>
        ) : (
          families.map((family) => (
            <FamilyCard
              key={family.id}
              family={family}
              onPress={() =>
                router.push({
                  pathname:
                    '/(protected)/(responsible)/family/[familyId]',
                  params: {
                    familyId: family.id,
                  },
                })
              }
            />
          ))
        )}
      </View>

      <TouchableOpacity
        style={styles.createButton}
        onPress={() => setIsCreateModalVisible(true)}
      >
        <Text style={styles.createButtonText}>
          Criar Nova Família
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.joinButton}
        onPress={() => setIsJoinModalVisible(true)}
      >
        <Text style={styles.joinButtonText}>
          Entrar em uma Família (via Código)
        </Text>
      </TouchableOpacity>

      <CreateFamilyModal
        visible={isCreateModalVisible}
        onClose={() => setIsCreateModalVisible(false)}
        onCreated={loadFamilies}
      />

      <JoinFamilyModal
        visible={isJoinModalVisible}
        onClose={() => setIsJoinModalVisible(false)}
        onJoined={loadFamilies}
      />

      <TouchableOpacity
        style={styles.logoutButton}
        onPress={handleSignOut}
      >
        <Text style={styles.logoutText}>Sair</Text>
      </TouchableOpacity>
    </ScreenScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  container: {
    flexGrow: 1,
    padding: 28,
  },
  greeting: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.textDark,
    marginTop: 24,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.textGray,
    marginBottom: 24,
  },
  familyList: {
    gap: 12,
  },
  emptyText: {
    color: Colors.textGray,
    fontSize: 15,
    textAlign: 'center',
    paddingVertical: 32,
  },
  createButton: {
    backgroundColor: Colors.primary,
    borderRadius: 28,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 24,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  joinButton: {
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: 28,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 12,
  },
  joinButtonText: {
    color: Colors.primary,
    fontSize: 15,
    fontWeight: '700',
  },
  logoutButton: {
    alignSelf: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 28,
    paddingVertical: 14,
    paddingHorizontal: 40,
    marginTop: 32,
  },
  logoutText: {
    color: Colors.textDark,
    fontWeight: '700',
    fontSize: 15,
  },
});