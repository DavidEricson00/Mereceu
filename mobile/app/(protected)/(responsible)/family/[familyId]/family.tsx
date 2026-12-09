import * as Clipboard from 'expo-clipboard';
import {
  router,
  useFocusEffect,
  useGlobalSearchParams,
} from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';

import { getFriendlyApiErrorMessage } from '@/api/error-messages';
import ChildMemberPointsCard from '@/components/ChildMemberPointsCard';
import ScreenScrollView from '@/components/Screen';
import {
  AppText,
  Avatar,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  LoadingState,
  SectionTitle,
  useToast,
} from '@/components/ui';
import { APP_ICONS, Colors, Radius, Spacing } from '@/constants/theme';
import { ApiError } from '@/errors/ApiError';
import { useResponsibleSession } from '@/hooks/use-responsible-session';
import type { FamilyDetailsResponse } from '@/schemas/family/family-management.schema';
import { getMe } from '@/services/authService';
import { getFamilyById, leaveFamily } from '@/services/familyService';
import { subscribeToFamilyUpdates } from '@/utils/familyUpdates';

export default function FamilyScreen() {
  const toast = useToast();
  const { familyId } = useGlobalSearchParams<{ familyId: string }>();
  const { session } = useResponsibleSession();

  const [family, setFamily] = useState<FamilyDetailsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const [leaveDialogVisible, setLeaveDialogVisible] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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

        if (me.role !== 'RESPONSIBLE' || me.user.id !== session.user.id) {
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
          setErrorMessage('Família não encontrada ou indisponível.');
        } else {
          setErrorMessage(getFriendlyApiErrorMessage(error));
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
      <View style={styles.standaloneState}>
        <LoadingState count={3} />
      </View>
    );
  }

  if (errorMessage || !family || family.id !== familyId) {
    return (
      <View style={styles.standaloneState}>
        <ErrorState
          message={errorMessage ?? 'Não foi possível carregar a família.'}
          onRetry={() => void loadFamily()}
        />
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
      toast.success('Código de convite copiado!');
    } catch {
      toast.error('Não foi possível copiar o código de convite.');
    }
  }

  async function confirmLeaveFamily() {
    try {
      setIsLeaving(true);
      await leaveFamily(familyId);
      setLeaveDialogVisible(false);
      toast.info('Você saiu da família.');
      router.replace('/(protected)/(responsible)/(main)/home');
    } catch (error) {
      setLeaveDialogVisible(false);
      toast.error(getFriendlyApiErrorMessage(error));
      setIsLeaving(false);
    }
  }

  return (
    <>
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
        <View style={styles.headerBlock}>
          <View style={styles.titleRow}>
            <AppText variant="title" style={styles.titleText}>
              {family.name}
            </AppText>
            {isAdmin ? (
              <Badge
                label="Administrador"
                tone="primary"
                icon={APP_ICONS.shield}
              />
            ) : null}
          </View>
          <AppText variant="body" color="textSecondary">
            Membros e configurações da família.
          </AppText>
        </View>

        {isAdmin && 'inviteCode' in family ? (
          <Card variant="elevated" style={styles.inviteCard}>
            <View style={styles.inviteHeader}>
              <AppText variant="subtitle">Código de convite</AppText>
              <AppText variant="caption" color="textGray">
                Compartilhe com outro responsável para entrar nesta família.
              </AppText>
            </View>

            <View style={styles.inviteCodeBox}>
              <AppText variant="pointsMedium" color="primary" style={styles.inviteCode}>
                {family.inviteCode}
              </AppText>
            </View>

            <Button
              title="Copiar código"
              variant="secondary"
              icon={APP_ICONS.copy}
              haptic
              onPress={() => void handleCopyInviteCode()}
            />
          </Card>
        ) : null}

        {isAdmin ? (
          <Button
            title="Gerenciar família"
            variant="primary"
            icon={APP_ICONS.settings}
            haptic
            onPress={() =>
              router.push({
                pathname:
                  '/(protected)/(responsible)/family/[familyId]/manage-family',
                params: { familyId },
              })
            }
          />
        ) : null}

        <View style={styles.section}>
          <SectionTitle title="Responsáveis" />

          {family.responsibles.length === 0 ? (
            <EmptyState
              icon={APP_ICONS.family}
              title="Nenhum responsável"
              description="Os responsáveis vinculados aparecerão aqui."
            />
          ) : (
            <View style={styles.list}>
              {family.responsibles.map((item) => (
                <Card key={item.id} variant="elevated" style={styles.memberCard}>
                  <Avatar
                    name={item.responsible.name}
                    uri={item.responsible.photoUrl}
                    size={48}
                  />
                  <View style={styles.memberInfo}>
                    <AppText variant="bodySemiBold" numberOfLines={1}>
                      {item.responsible.name}
                      {item.responsibleId === session.user.id ? ' (você)' : ''}
                    </AppText>
                    <Badge
                      label={
                        item.role === 'ADMINISTRADOR'
                          ? 'Administrador'
                          : 'Responsável'
                      }
                      tone={
                        item.role === 'ADMINISTRADOR' ? 'primary' : 'neutral'
                      }
                    />
                  </View>
                </Card>
              ))}
            </View>
          )}
        </View>

        <View style={styles.section}>
          <SectionTitle title="Crianças" />

          {family.children.length === 0 ? (
            <EmptyState
              icon={APP_ICONS.child}
              title="Nenhuma criança na família"
              description="Adicione crianças em Gerenciar família para começar."
            />
          ) : (
            <View style={styles.list}>
              {family.children.map((item) => (
                <ChildMemberPointsCard
                  key={item.id}
                  name={item.child.name}
                  username={item.child.username}
                  photoUrl={item.child.photoUrl}
                  points={item.points}
                />
              ))}
            </View>
          )}
        </View>

        <View style={styles.leaveSection}>
          {isLastAdmin ? (
            <Card variant="gold" style={styles.warningCard}>
              <AppText variant="caption" color="goldDark">
                Você é o único administrador desta família. Promova outro
                responsável antes de sair.
              </AppText>
            </Card>
          ) : null}

          <Button
            title="Sair da família"
            variant="danger"
            icon={APP_ICONS.logout}
            disabled={isLastAdmin || isLeaving}
            loading={isLeaving}
            onPress={() => setLeaveDialogVisible(true)}
          />
        </View>
      </ScreenScrollView>

      <ConfirmDialog
        visible={leaveDialogVisible}
        title="Sair da família?"
        message="Você deixará de participar desta família, mas sua conta não será excluída."
        confirmLabel="Sair"
        cancelLabel="Cancelar"
        tone="danger"
        loading={isLeaving}
        onCancel={() => setLeaveDialogVisible(false)}
        onConfirm={() => void confirmLeaveFamily()}
      />
    </>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  container: {
    padding: Spacing.lg,
    gap: Spacing.lg,
  },
  standaloneState: {
    flex: 1,
    backgroundColor: Colors.background,
    padding: Spacing.lg,
    justifyContent: 'center',
  },
  headerBlock: {
    gap: Spacing.xxs,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  titleText: {
    flexShrink: 1,
  },
  inviteCard: {
    gap: Spacing.md,
  },
  inviteHeader: {
    gap: Spacing.xxs,
  },
  inviteCodeBox: {
    backgroundColor: Colors.primarySoft,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    alignItems: 'center',
  },
  inviteCode: {
    letterSpacing: 3,
  },
  section: {
    gap: Spacing.sm,
  },
  list: {
    gap: Spacing.sm,
  },
  memberCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  memberInfo: {
    flex: 1,
    alignItems: 'flex-start',
    gap: Spacing.xxs,
  },
  leaveSection: {
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  warningCard: {
    gap: Spacing.xs,
  },
});
