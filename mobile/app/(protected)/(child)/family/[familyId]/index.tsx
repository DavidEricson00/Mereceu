import { useGlobalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import ScreenScrollView from '@/components/Screen';
import { Colors } from '@/constants/colors';
import { useAuth } from '@/context/AuthContext';
import type { FamilyDetailsResponse } from '@/schemas/family/family-management.schema';
import { getFamilyById } from '@/services/familyService';

export default function ChildFamilyHomeScreen() {
  const { familyId } = useGlobalSearchParams<{ familyId: string }>();
  const { session } = useAuth();

  const [family, setFamily] =
    useState<FamilyDetailsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] =
    useState<string | null>(null);

  useEffect(() => {
    if (!familyId) {
      setErrorMessage('Família inválida.');
      setIsLoading(false);
      return;
    }

    loadFamily();
  }, [familyId]);

  async function loadFamily() {
    try {
      setIsLoading(true);
      setErrorMessage(null);

      const result = await getFamilyById(familyId);
      setFamily(result);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Não foi possível carregar a família.',
      );
    } finally {
      setIsLoading(false);
    }
  }

  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator
          size="large"
          color={Colors.primary}
        />
      </View>
    );
  }

  if (errorMessage || !family) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>
          {errorMessage ??
            'Não foi possível carregar a família.'}
        </Text>
      </View>
    );
  }

  const currentChild =
    session?.role === 'CHILD'
      ? family.children.find(
          (item) => item.childId === session.user.id,
        )
      : undefined;

  return (
    <ScreenScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
    >
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.label}>Família</Text>
          <Text style={styles.title}>{family.name}</Text>
        </View>

        <View style={styles.pointsCard}>
          <Text style={styles.pointsValue}>
            {currentChild?.points ?? 0}
          </Text>
          <Text style={styles.pointsLabel}>pontos</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Resumo</Text>

      <View style={styles.card}>
        <Text style={styles.cardValue}>
          {family.responsibles.length}
        </Text>
        <Text style={styles.cardLabel}>Responsáveis</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardValue}>
          {family.children.length}
        </Text>
        <Text style={styles.cardLabel}>Crianças</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardValue}>
          {family.tasks.length}
        </Text>
        <Text style={styles.cardLabel}>Tarefas</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardValue}>
          {family.rewards.length}
        </Text>
        <Text style={styles.cardLabel}>Recompensas</Text>
      </View>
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
    padding: 24,
    paddingBottom: 40,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
    padding: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 32,
  },
  headerText: {
    flex: 1,
    paddingRight: 16,
  },
  label: {
    color: Colors.textGray,
    fontSize: 14,
    marginBottom: 4,
  },
  title: {
    color: Colors.textDark,
    fontSize: 26,
    fontWeight: '700',
  },
  pointsCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: 'center',
  },
  pointsValue: {
    color: Colors.primary,
    fontSize: 20,
    fontWeight: '700',
  },
  pointsLabel: {
    color: Colors.textGray,
    fontSize: 12,
    marginTop: 2,
  },
  sectionTitle: {
    color: Colors.textDark,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 18,
    marginBottom: 12,
  },
  cardValue: {
    color: Colors.primary,
    fontSize: 24,
    fontWeight: '700',
  },
  cardLabel: {
    color: Colors.textGray,
    fontSize: 14,
    marginTop: 4,
  },
  errorText: {
    color: Colors.textDark,
    fontSize: 15,
    textAlign: 'center',
  },
});