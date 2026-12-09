import { useEffect, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';

import ScreenScrollView from '@/components/Screen';
import {
  RedemptionCard,
} from '@/components/reward-redemptions/RedemptionCard';
import {
  AppText,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  LoadingState,
  SectionTitle,
  useToast,
} from '@/components/ui';
import { APP_ICONS, Colors, Spacing } from '@/constants/theme';
import { useRewardPermissions } from '@/hooks/use-reward-permissions';
import { useRewardRedemptionActions } from '@/hooks/use-reward-redemption-actions';
import { useRewardRedemptions } from '@/hooks/use-reward-redemptions';
import type {
  RewardRedemptionResponse,
} from '@/schemas/reward-redemption/reward-redemption-response.schema';
import {
  refreshRedemptionChildPhoto,
} from '@/services/rewardRedemptionService';
import { getRewardById, getRewards } from '@/services/rewardService';
import {
  getRewardRedemptionErrorMessage,
  shouldRefreshAfterRedemptionError,
} from '@/utils/rewardRedemptionErrors';

interface RewardRedemptionsScreenProps {
  familyId: string | undefined;
  role: 'child' | 'responsible';
  childId?: string;
  onRefreshPoints?: () => Promise<void>;
  isRefreshingPoints?: boolean;
}

type PendingRedemptionAction = {
  redemption: RewardRedemptionResponse;
  action: 'approve' | 'reject';
} | null;

export function RewardRedemptionsScreen(props: RewardRedemptionsScreenProps) {
  return (
    <RewardRedemptionsContent
      key={`${props.familyId}:${props.role}:${props.childId}`}
      {...props}
    />
  );
}

function RewardRedemptionsContent({
  familyId,
  role,
  childId,
  onRefreshPoints,
  isRefreshingPoints = false,
}: RewardRedemptionsScreenProps) {
  const toast = useToast();
  const isResponsible = role === 'responsible';

  const permissions = useRewardPermissions();
  const actions = useRewardRedemptionActions();

  const [pendingAction, setPendingAction] =
    useState<PendingRedemptionAction>(null);

  const hasPermission =
    !permissions.isLoading &&
    !permissions.errorMessage &&
    (isResponsible
      ? permissions.canReview
      : permissions.canRedeem && Boolean(childId));

  const list = useRewardRedemptions(
    familyId,
    isResponsible ? { status: 'PENDENTE' } : { childId },
    hasPermission,
  );

  const visibleRedemptions = list.redemptions
    .filter((redemption) =>
      isResponsible
        ? redemption.status === 'PENDENTE'
        : redemption.child.id === childId,
    )
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  const [rewardImages, setRewardImages] = useState<
    Record<string, string | null>
  >({});

  useEffect(() => {
    let active = true;

    if (
      !familyId ||
      !hasPermission ||
      isResponsible ||
      list.isLoading ||
      list.isRefreshing
    ) {
      return;
    }

    if (!list.redemptions.some((item) => item.rewardId !== null)) {
      setRewardImages({});
      return;
    }

    void getRewards(familyId)
      .then((rewards) => {
        if (active) {
          setRewardImages(
            Object.fromEntries(
              rewards.map((reward) => [reward.id, reward.imageUrl]),
            ),
          );
        }
      })
      .catch(() => {
        if (active) setRewardImages({});
      });

    return () => {
      active = false;
    };
  }, [
    familyId,
    hasPermission,
    isResponsible,
    list.redemptions,
    list.isLoading,
    list.isRefreshing,
  ]);

  const busy = actions.isProcessing || list.isRefreshing || list.isLoading;

  async function refreshData() {
    await Promise.all([list.refresh(), onRefreshPoints?.()]);
  }

  async function handleAction(
    redemption: RewardRedemptionResponse,
    action: 'approve' | 'reject',
  ) {
    if (
      !familyId ||
      !isResponsible ||
      !hasPermission ||
      busy ||
      redemption.status !== 'PENDENTE'
    ) {
      return;
    }

    try {
      const result =
        action === 'approve'
          ? await actions.approve(familyId, redemption.id, async () => {
              await list.refresh();
            })
          : await actions.reject(familyId, redemption.id, async () => {
              await list.refresh();
            });

      if (!result) {
        return;
      }

      setPendingAction(null);

      if (action === 'approve') {
        toast.success(`Resgate de "${redemption.rewardName}" aprovado!`);
      } else {
        toast.info(
          'Resgate recusado. Os pontos foram devolvidos à criança.',
        );
      }
    } catch (error) {
      if (shouldRefreshAfterRedemptionError(error)) {
        await list.refresh();
      }

      setPendingAction(null);
      toast.error(getRewardRedemptionErrorMessage(error, action));
    }
  }

  function confirmAction(
    redemption: RewardRedemptionResponse,
    action: 'approve' | 'reject',
  ) {
    if (busy || !hasPermission) {
      return;
    }

    setPendingAction({ redemption, action });
  }

  return (
    <>
      <ScreenScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={list.isRefreshing || isRefreshingPoints}
            colors={[Colors.primary]}
            tintColor={Colors.primary}
            onRefresh={() => {
              if (permissions.errorMessage || !hasPermission) {
                void permissions.retry();
              }

              void refreshData();
            }}
          />
        }
      >
        <View style={styles.headerBlock}>
          <AppText variant="title">
            {isResponsible ? 'Resgates pendentes' : 'Meus resgates'}
          </AppText>
          <AppText variant="body" color="textSecondary">
            {isResponsible
              ? 'Analise os pedidos de recompensas das crianças da família.'
              : 'Acompanhe seus pedidos de recompensas e o resultado.'}
          </AppText>
        </View>

        {!familyId ? (
          <ErrorState
            title="Família não identificada"
            message="Volte para a tela inicial e selecione uma família."
          />
        ) : permissions.isLoading ? (
          <LoadingState count={2} />
        ) : !hasPermission ? (
          <ErrorState
            message={
              permissions.errorMessage ??
              'Você não possui permissão para acessar estes resgates.'
            }
            onRetry={() => void permissions.retry()}
          />
        ) : list.isLoading ? (
          <LoadingState count={3} />
        ) : list.errorMessage ? (
          <ErrorState
            message={list.errorMessage}
            onRetry={() => void list.retry()}
          />
        ) : visibleRedemptions.length === 0 ? (
          <EmptyState
            icon={APP_ICONS.rewards}
            title={
              isResponsible
                ? 'Nenhum resgate pendente'
                : 'Nenhum resgate solicitado'
            }
            description={
              isResponsible
                ? 'Quando uma criança pedir uma recompensa na loja, ela aparecerá aqui.'
                : 'Visite a loja para trocar seus pontos por recompensas.'
            }
          />
        ) : (
          <View style={styles.list}>
            {isResponsible ? (
              <SectionTitle
                title={
                  visibleRedemptions.length === 1
                    ? '1 resgate pendente'
                    : `${visibleRedemptions.length} resgates pendentes`
                }
              />
            ) : null}

            {visibleRedemptions.map((redemption) => (
              <RedemptionCard
                key={redemption.id}
                redemption={redemption}
                showChild={isResponsible}
                rewardImageUrl={
                  redemption.rewardId
                    ? (rewardImages[redemption.rewardId] ?? null)
                    : null
                }
                onRefreshRewardImage={
                  familyId && redemption.rewardId
                    ? async () => {
                        const reward = await getRewardById(
                          familyId,
                          redemption.rewardId!,
                        );
                        return reward.imageUrl;
                      }
                    : undefined
                }
                disabled={busy}
                isProcessing={actions.processing?.targetId === redemption.id}
                onRefreshChildPhoto={
                  familyId && isResponsible
                    ? () =>
                        refreshRedemptionChildPhoto(
                          familyId,
                          redemption.id,
                          redemption.child.id,
                        )
                    : undefined
                }
                onApprove={
                  isResponsible
                    ? () => confirmAction(redemption, 'approve')
                    : undefined
                }
                onReject={
                  isResponsible
                    ? () => confirmAction(redemption, 'reject')
                    : undefined
                }
              />
            ))}
          </View>
        )}
      </ScreenScrollView>

      <ConfirmDialog
        visible={pendingAction !== null}
        title={
          pendingAction?.action === 'approve'
            ? 'Aprovar resgate?'
            : 'Recusar resgate?'
        }
        message={
          pendingAction
            ? pendingAction.action === 'approve'
              ? `Confirmar "${pendingAction.redemption.rewardName}" para ${pendingAction.redemption.child.name}? Os ${pendingAction.redemption.costPoints} pontos já foram reservados.`
              : `Recusar "${pendingAction.redemption.rewardName}"? Os ${pendingAction.redemption.costPoints} pontos serão devolvidos à criança.`
            : ''
        }
        confirmLabel={
          pendingAction?.action === 'approve' ? 'Aprovar' : 'Recusar'
        }
        cancelLabel="Voltar"
        tone={pendingAction?.action === 'approve' ? 'primary' : 'danger'}
        loading={actions.isProcessing}
        onCancel={() => setPendingAction(null)}
        onConfirm={() => {
          if (pendingAction) {
            void handleAction(pendingAction.redemption, pendingAction.action);
          }
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  headerBlock: {
    gap: Spacing.xxs,
  },
  list: {
    gap: Spacing.md,
  },
});
