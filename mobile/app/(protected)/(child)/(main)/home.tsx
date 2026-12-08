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

import { FamilyCard } from '@/components/FamilyCard';
import { JoinFamilyModal } from '@/components/JoinFamilyModal';
import ScreenScrollView from '@/components/Screen';
import { Colors } from '@/constants/colors';
import { useChildSession } from '@/hooks/use-child-session';
import type {
  FamilySummary,
  FamilySummaryAdmin,
} from '@/schemas/family/family-response.schema';
import { getFamilies } from '@/services/familyService';

export default function ChildHomeScreen() {
  const { session } = useChildSession();

  const [families, setFamilies] = useState<
    (FamilySummary | FamilySummaryAdmin)[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isJoinModalVisible, setIsJoinModalVisible] = useState(false);

  const loadFamilies = useCallback(async () => {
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
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadFamilies();
    }, [loadFamilies]),
  );

  return (
    <ScreenScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
    >
      <Text style={styles.greeting}>E aí, {session.user.name}!</Text>
      <Text style={styles.subtitle}>Suas famílias</Text>

      <View style={styles.familyList}>
        {isLoading ? (
          <ActivityIndicator size="large" color={Colors.primary} />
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
                pathname: '/(protected)/(child)/family/[familyId]',
                params: { familyId: family.id },
              })
            }
          />
        ))
        )}
      </View>

      <TouchableOpacity
        style={styles.joinButton}
        onPress={() => setIsJoinModalVisible(true)}
      >
        <Text style={styles.joinButtonText}>Entrar em Família</Text>
      </TouchableOpacity>

      <JoinFamilyModal
        visible={isJoinModalVisible}
        onClose={() => setIsJoinModalVisible(false)}
        onJoined={loadFamilies}
      />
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
  joinButton: {
    backgroundColor: Colors.primary,
    borderRadius: 28,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 24,
  },
  joinButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});