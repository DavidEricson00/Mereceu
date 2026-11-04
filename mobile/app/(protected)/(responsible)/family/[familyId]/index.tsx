import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Colors } from '@/constants/colors';
import type { FamilyDetailsResponse } from '@/schemas/family/family-management.schema';
import { getFamilyById } from '@/services/familyService';

export default function ResponsibleFamilyHomeScreen() {
  const { familyId } = useLocalSearchParams<{ familyId: string }>();

  const [family, setFamily] =
    useState<FamilyDetailsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] =
    useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!familyId) {
        setErrorMessage('Família inválida.');
        setIsLoading(false);
        return;
      }

      loadFamily();
    }, [familyId]),
  );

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

  const pendingReviews = family.tasks.filter(
    (task) => task.status === 'EM_ANALISE',
  ).length;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{family.name}</Text>
      <Text style={styles.subtitle}>
        Resumo da família
      </Text>

      <View style={styles.card}>
        <Text style={styles.cardValue}>
          {family.responsibles.length}
        </Text>
        <Text style={styles.cardLabel}>
          Responsáveis
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardValue}>
          {family.children.length}
        </Text>
        <Text style={styles.cardLabel}>
          Crianças
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardValue}>
          {family.tasks.length}
        </Text>
        <Text style={styles.cardLabel}>
          Tarefas
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardValue}>
          {pendingReviews}
        </Text>
        <Text style={styles.cardLabel}>
          Aguardando revisão
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    padding: 24,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
    padding: 24,
  },
  title: {
    color: Colors.textDark,
    fontSize: 26,
    fontWeight: '700',
  },
  subtitle: {
    color: Colors.textGray,
    fontSize: 15,
    marginTop: 4,
    marginBottom: 24,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  cardValue: {
    color: Colors.textDark,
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