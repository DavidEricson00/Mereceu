import * as Clipboard from 'expo-clipboard';
import {
  router,
  useFocusEffect,
  useGlobalSearchParams,
} from 'expo-router';
import { useCallback, useState } from 'react';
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
import { useResponsibleSession } from '@/hooks/use-responsible-session';
import type { FamilyDetailsResponse } from '@/schemas/family/family-management.schema';
import {
  getFamilyById,
  leaveFamily,
} from '@/services/familyService';

export default function FamilyScreen() {
  const { familyId } = useGlobalSearchParams<{ familyId: string }>();
  const { session } = useResponsibleSession();

  const [family, setFamily] = useState<FamilyDetailsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLeaving, setIsLeaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (errorMessage || !family) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>
          {errorMessage ?? 'Não foi possível carregar a família.'}
        </Text>
      </View>
    );
  }

  const currentMembership = family.responsibles.find(
    (item) => item.responsibleId === session.user.id,
  );

  const isAdmin = currentMembership?.role === 'ADMINISTRADOR';

  const adminCount = family.responsibles.filter(
    (item) => item.role === 'ADMINISTRADOR',
  ).length;

  const isLastAdmin = isAdmin && adminCount === 1;

  async function handleCopyInviteCode() {
    if (!family || !('inviteCode' in family)) {
      return;
    }

    try {
      await Clipboard.setStringAsync(family.inviteCode);

      Alert.alert(
        'Código copiado',
        'O código de convite foi copiado para a área de transferência.',
      );
    } catch {
      Alert.alert(
        'Erro',
        'Não foi possível copiar o código de convite.',
      );
    }
  }

  function handleLeaveFamily() {
    if (isLastAdmin) {
      Alert.alert(
        'Não é possível sair',
        'Você é o único administrador desta família. Promova outro responsável a administrador antes de sair.',
      );
      return;
    }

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

      router.replace('/(protected)/(responsible)/(main)/home');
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

  return (
    <ScreenScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
    >
      <Text style={styles.title}>{family.name}</Text>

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

      <Text style={styles.sectionTitle}>Crianças</Text>

      {family.children.length === 0 ? (
        <Text style={styles.emptyText}>
          Nenhuma criança na família.
        </Text>
      ) : (
        family.children.map((item) => (
          <View key={item.id} style={styles.memberCard}>
            <Text style={styles.memberName}>
              {item.child.name}
            </Text>

            <Text style={styles.memberInfo}>
              @{item.child.username}
            </Text>

            <Text style={styles.points}>
              {item.points} pontos
            </Text>
          </View>
        ))
      )}

      {isAdmin && 'inviteCode' in family && (
        <View style={styles.adminSection}>
          <Text style={styles.sectionTitle}>
            Código de convite
          </Text>

          <View style={styles.inviteContainer}>
            <Text style={styles.inviteCode}>
              {family.inviteCode}
            </Text>

            <TouchableOpacity
              style={styles.copyButton}
              onPress={handleCopyInviteCode}
            >
              <Text style={styles.copyButtonText}>
                Copiar código
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {isAdmin && (
        <>
          <View style={styles.adminNotice}>
            <Text style={styles.adminNoticeText}>
              Você é administrador desta família.
            </Text>
          </View>

          <TouchableOpacity
            style={styles.manageButton}
            onPress={() =>
              router.push({
                pathname:
                  '/(protected)/(responsible)/family/[familyId]/manage-family',
                params: { familyId },
              })
            }
          >
            <Text style={styles.manageButtonText}>
              Gerenciar família
            </Text>
          </TouchableOpacity>
        </>
      )}

      <View style={styles.leaveSection}>
        {isLastAdmin && (
          <Text style={styles.leaveWarning}>
            Você não pode sair enquanto for o único administrador da
            família. Promova outro responsável a administrador antes
            de sair.
          </Text>
        )}

        <TouchableOpacity
          style={[
            styles.leaveButton,
            (isLastAdmin || isLeaving) &&
              styles.leaveButtonDisabled,
          ]}
          onPress={handleLeaveFamily}
          disabled={isLastAdmin || isLeaving}
        >
          {isLeaving ? (
            <ActivityIndicator color="#C62828" />
          ) : (
            <Text
              style={[
                styles.leaveButtonText,
                isLastAdmin &&
                  styles.leaveButtonTextDisabled,
              ]}
            >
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
    marginBottom: 24,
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
  points: {
    color: Colors.primary,
    fontSize: 14,
    fontWeight: '600',
    marginTop: 8,
  },
  emptyText: {
    color: Colors.textGray,
    fontSize: 14,
  },
  adminSection: {
    marginTop: 8,
  },
  inviteContainer: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 16,
  },
  inviteCode: {
    color: Colors.textDark,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: 2,
  },
  copyButton: {
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: 20,
    paddingVertical: 10,
    alignItems: 'center',
    marginTop: 12,
  },
  copyButtonText: {
    color: Colors.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  adminNotice: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 16,
    marginTop: 24,
  },
  adminNoticeText: {
    color: Colors.textDark,
    fontSize: 14,
    fontWeight: '600',
  },
  manageButton: {
    backgroundColor: Colors.primary,
    borderRadius: 28,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 16,
  },
  manageButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  leaveSection: {
    marginTop: 32,
  },
  leaveWarning: {
    color: '#A15C00',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  leaveButton: {
    borderWidth: 1,
    borderColor: '#C62828',
    borderRadius: 28,
    paddingVertical: 15,
    alignItems: 'center',
  },
  leaveButtonDisabled: {
    borderColor: Colors.border,
    opacity: 0.6,
  },
  leaveButtonText: {
    color: '#C62828',
    fontSize: 16,
    fontWeight: '700',
  },
  leaveButtonTextDisabled: {
    color: Colors.textGray,
  },
  errorText: {
    color: Colors.textDark,
    fontSize: 15,
    textAlign: 'center',
  },
});