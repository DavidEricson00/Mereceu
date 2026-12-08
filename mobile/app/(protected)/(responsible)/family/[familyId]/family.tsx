import * as Clipboard from 'expo-clipboard';
import {
  router,
  useFocusEffect,
  useGlobalSearchParams,
} from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import ChildMemberPointsCard from '@/components/ChildMemberPointsCard';
import ScreenScrollView from '@/components/Screen';
import { Colors } from '@/constants/colors';
import { subscribeToFamilyUpdates } from '@/utils/familyUpdates';
import { ApiError } from '@/errors/ApiError';
import { useResponsibleSession } from '@/hooks/use-responsible-session';
import type { FamilyDetailsResponse } from '@/schemas/family/family-management.schema';
import {
  getFamilyById,
  leaveFamily,
} from '@/services/familyService';

import { getMe } from '@/services/authService';

export default function FamilyScreen() {
  const { familyId } = useGlobalSearchParams<{
    familyId: string;
  }>();

  const { session } = useResponsibleSession();

  const [family, setFamily] =
    useState<FamilyDetailsResponse | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);

  const [errorMessage, setErrorMessage] =
    useState<string | null>(null);

  const requestId = useRef(0);

  const loadFamily = useCallback(
    async (refreshing = false) => {
      const currentRequest = ++requestId.current;

      try {
        setIsLoading(!refreshing);
        setIsRefreshing(refreshing);
        setErrorMessage(null);

        if (!familyId) {
          throw new Error('Família inválida.');
        }

        const me = await getMe();

        if (
          me.role !== 'RESPONSIBLE' ||
          me.user.id !== session.user.id
        ) {
          throw new Error(
            'Você não tem permissão para consultar esta família.',
          );
        }

        const result = await getFamilyById(familyId);

        if (currentRequest === requestId.current) {
          setFamily(result);
        }
      } catch (error) {
        if (currentRequest !== requestId.current) {
          return;
        }

        const apiError = ApiError.from(error);

        setFamily(null);

        if (apiError.statusCode === 403) {
          setErrorMessage(
            'Você não tem permissão para acessar esta família.',
          );
        } else if (apiError.statusCode === 404) {
          setErrorMessage(
            'Família não encontrada ou indisponível.',
          );
        } else {
          setErrorMessage(apiError.displayMessage);
        }
      } finally {
        if (currentRequest === requestId.current) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [familyId, session.user.id],
  );

  useFocusEffect(
    useCallback(() => {
      void loadFamily();

      const unsubscribe = subscribeToFamilyUpdates((update) => {
        if (update.type === 'points-changed' && update.familyId === familyId) {
          void loadFamily(true);
        }
      });

      return () => {
        unsubscribe();
        requestId.current += 1;
      };
    }, [loadFamily, familyId]),
  );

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

  if (errorMessage || !family || family.id !== familyId) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>
          {errorMessage ??
            'Não foi possível carregar a família.'}
        </Text>

        <TouchableOpacity
          style={styles.retryButton}
          onPress={() => void loadFamily()}
          accessibilityRole="button"
        >
          <Text style={styles.copyButtonText}>
            Tentar novamente
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  const currentMembership = family.responsibles.find(
    (item) => item.responsibleId === session.user.id,
  );

  const isAdmin =
    currentMembership?.role === 'ADMINISTRADOR';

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

      router.replace(
        '/(protected)/(responsible)/(main)/home',
      );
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
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={() => void loadFamily(true)}
          colors={[Colors.primary]}
          tintColor={Colors.primary}
        />
      }
    >
      <Text style={styles.title}>
        {family.name}
      </Text>

      <Text style={styles.sectionTitle}>
        Responsáveis
      </Text>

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
        Crianças
      </Text>

      {family.children.length === 0 ? (
        <Text style={styles.emptyText}>
          Nenhuma criança na família.
        </Text>
      ) : (
        family.children.map((item) => (
          <ChildMemberPointsCard
            key={item.id}
            name={item.child.name}
            username={item.child.username}
            photoUrl={item.child.photoUrl}
            points={item.points}
          />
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
            Você não pode sair enquanto for o único
            administrador da família. Promova outro
            responsável a administrador antes de sair.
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
  retryButton: {
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 10,
    marginTop: 16,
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
