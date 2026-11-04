import { router, useGlobalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import ScreenScrollView from '@/components/Screen';
import { Colors } from '@/constants/colors';
import { useChildSession } from '@/hooks/use-child-session';
import type { FamilyDetailsResponse } from '@/schemas/family/family-management.schema';
import {
  getFamilyById,
  leaveFamily,
} from '@/services/familyService';

export default function ChildFamilyScreen() {
  const { familyId } = useGlobalSearchParams<{ familyId: string }>();
  const { session } = useChildSession();

  const [family, setFamily] =
    useState<FamilyDetailsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLeaving, setIsLeaving] = useState(false);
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

  function handleLeaveFamily() {
    Alert.alert(
      'Sair da família',
      'Deseja realmente sair desta família? Sua conta não será excluída.',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Sair',
          style: 'destructive',
          onPress: confirmLeaveFamily,
        },
      ],
    );
  }

  async function confirmLeaveFamily() {
    try {
      setIsLeaving(true);

      await leaveFamily(familyId);

      router.replace('/(protected)/(child)/(main)/home');
    } catch (error) {
      Alert.alert(
        'Erro',
        error instanceof Error
          ? error.message
          : 'Não foi possível sair da família.',
      );

      setIsLeaving(false);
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

  const currentChild = family.children.find(
    (item) => item.childId === session.user.id,
  );

  const otherChildren = family.children.filter(
    (item) => item.childId !== session.user.id,
  );

  return (
    <ScreenScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
    >
      <Text style={styles.title}>{family.name}</Text>

      <View style={styles.pointsCard}>
        <Text style={styles.pointsLabel}>Seus pontos</Text>

        <Text style={styles.pointsValue}>
          {currentChild?.points ?? 0}
        </Text>
      </View>

      <Text style={styles.sectionTitle}>Responsáveis</Text>

      {family.responsibles.length === 0 ? (
        <Text style={styles.emptyText}>
          Nenhum responsável encontrado.
        </Text>
      ) : (
        family.responsibles.map((item) => (
          <View key={item.id} style={styles.memberCard}>
            <Text style={styles.memberName}>
              {item.responsible.name}
            </Text>

            <Text style={styles.memberInfo}>
              {item.role === 'ADMINISTRADOR'
                ? 'Administrador'
                : 'Responsável'}
            </Text>
          </View>
        ))
      )}

      <Text style={styles.sectionTitle}>
        Outras crianças
      </Text>

      {otherChildren.length === 0 ? (
        <Text style={styles.emptyText}>
          Não há outras crianças nesta família.
        </Text>
      ) : (
        otherChildren.map((item) => (
          <View key={item.id} style={styles.memberCard}>
            <Text style={styles.memberName}>
              {item.child.name}
            </Text>

            <Text style={styles.memberInfo}>
              @{item.child.username}
            </Text>

            <Text style={styles.memberPoints}>
              {item.points} pontos
            </Text>
          </View>
        ))
      )}

      <View style={styles.leaveSection}>
        <TouchableOpacity
          style={[
            styles.leaveButton,
            isLeaving && styles.leaveButtonDisabled,
          ]}
          onPress={handleLeaveFamily}
          disabled={isLeaving}
        >
          {isLeaving ? (
            <ActivityIndicator color="#C62828" />
          ) : (
            <Text style={styles.leaveButtonText}>
              Sair da família
            </Text>
          )}
        </TouchableOpacity>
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
  title: {
    color: Colors.textDark,
    fontSize: 26,
    fontWeight: '700',
    marginBottom: 20,
  },
  pointsCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 18,
    marginBottom: 16,
  },
  pointsLabel: {
    color: Colors.textGray,
    fontSize: 14,
  },
  pointsValue: {
    color: Colors.primary,
    fontSize: 28,
    fontWeight: '700',
    marginTop: 4,
  },
  sectionTitle: {
    color: Colors.textDark,
    fontSize: 18,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 12,
  },
  memberCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
  },
  memberName: {
    color: Colors.textDark,
    fontSize: 16,
    fontWeight: '600',
  },
  memberInfo: {
    color: Colors.textGray,
    fontSize: 14,
    marginTop: 4,
  },
  memberPoints: {
    color: Colors.primary,
    fontSize: 14,
    fontWeight: '600',
    marginTop: 8,
  },
  emptyText: {
    color: Colors.textGray,
    fontSize: 14,
  },
  leaveSection: {
    marginTop: 32,
  },
  leaveButton: {
    borderWidth: 1,
    borderColor: '#C62828',
    borderRadius: 28,
    paddingVertical: 15,
    alignItems: 'center',
  },
  leaveButtonDisabled: {
    opacity: 0.6,
  },
  leaveButtonText: {
    color: '#C62828',
    fontSize: 16,
    fontWeight: '700',
  },
  errorText: {
    color: Colors.textDark,
    fontSize: 15,
    textAlign: 'center',
  },
});