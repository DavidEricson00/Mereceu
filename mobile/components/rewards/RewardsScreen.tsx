import { useIsFocused } from '@react-navigation/native';
import { useEffect, useRef, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';

import { getFriendlyApiErrorMessage } from '@/api/error-messages';
import ChildPointsCard from '@/components/ChildPointsCard';
import ScreenScrollView from '@/components/Screen';
import {
  RedemptionButton,
} from '@/components/reward-redemptions/RedemptionButton';
import { RewardCard } from '@/components/rewards/RewardCard';
import { RewardDetails } from '@/components/rewards/RewardDetails';
import { RewardForm } from '@/components/rewards/RewardForm';
import {
  AppText,
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  LoadingState,
  SectionTitle,
  useToast,
} from '@/components/ui';
import { APP_ICONS, Colors, Spacing } from '@/constants/theme';
import type { useChildPoints } from '@/hooks/use-child-points';
import { useFamilyRewards } from '@/hooks/use-family-rewards';
import { useRewardDetails } from '@/hooks/use-reward-details';
import { useRewardPermissions } from '@/hooks/use-reward-permissions';
import { useRewardRequest } from '@/hooks/use-reward-request';
import { useScreenBack } from '@/hooks/use-screen-back';
import {
  deleteReward,
  getRewardById,
  updateReward,
} from '@/services/rewardService';

interface RewardsScreenProps {
  familyId: string | undefined;
  allowManagement: boolean;
  childPoints?: ReturnType<typeof useChildPoints>;
}

type ScreenMode =
  | { type: 'list' }
  | { type: 'create' }
  | { type: 'details'; rewardId: string }
  | { type: 'edit'; rewardId: string };

type ManageDialog = 'toggle' | 'delete' | null;

export function RewardsScreen({
  familyId,
  allowManagement,
  childPoints,
}: RewardsScreenProps) {
  return (
    <RewardsScreenContent
      key={`${familyId ?? 'no-family'}:${allowManagement}`}
      familyId={familyId}
      allowManagement={allowManagement}
      childPoints={childPoints}
    />
  );
}

function RewardsScreenContent({
  familyId,
  allowManagement,
  childPoints,
}: RewardsScreenProps) {
  const toast = useToast();
  const isFocused = useIsFocused();

  const [mode, setMode] = useState<ScreenMode>({ type: 'list' });
  const [mutating, setMutating] = useState(false);
  const [manageDialog, setManageDialog] = useState<ManageDialog>(null);
  const mutationRef = useRef(false);

  const permissions = useRewardPermissions();

  const canManage =
    allowManagement &&
    permissions.canManage &&
    !permissions.isLoading &&
    !permissions.errorMessage;

  const list = useFamilyRewards(familyId, canManage);

  const selectedRewardId =
    mode.type === 'details' || mode.type === 'edit'
      ? mode.rewardId
      : undefined;

  const details = useRewardDetails(familyId, selectedRewardId);

  const canRedeem =
    !allowManagement &&
    permissions.canRedeem &&
    !permissions.isLoading &&
    !permissions.errorMessage;

  async function refreshStore() {
    await Promise.all([
      list.refresh(),
      childPoints?.refresh(),
      selectedRewardId ? details.retry() : Promise.resolve(),
    ]);
  }

  const redemption = useRewardRequest({
    familyId,
    canRedeem,
    points: childPoints?.errorMessage ? null : (childPoints?.points ?? null),
    isLoadingPoints:
      !childPoints ||
      childPoints.isLoading ||
      childPoints.isRefreshing ||
      list.isLoading ||
      list.isRefreshing,
    onRefresh: refreshStore,
  });

  const retryDetails = details.retry;
  const wasFocusedRef = useRef(isFocused);

  useEffect(() => {
    const returnedToScreen = isFocused && !wasFocusedRef.current;
    wasFocusedRef.current = isFocused;

    if (returnedToScreen && mode.type === 'details') {
      void retryDetails();
    }
  }, [isFocused, mode.type, retryDetails]);

  const selectedReward =
    details.reward && (canManage || details.reward.active)
      ? details.reward
      : null;

  const isFormMode = mode.type === 'create' || mode.type === 'edit';
  const formAvailable =
    canManage &&
    Boolean(familyId) &&
    (mode.type === 'create' ||
      (mode.type === 'edit' && Boolean(selectedReward)));

  function renderChildPoints() {
    if (allowManagement || !childPoints) {
      return null;
    }

    return (
      <ChildPointsCard
        points={childPoints.points}
        familyName={childPoints.familyName}
        isLoading={childPoints.isLoading}
        errorMessage={childPoints.errorMessage}
        onRetry={() => void childPoints.retry()}
      />
    );
  }

  function returnToList(refreshList = false) {
    setMode({ type: 'list' });
    if (refreshList) {
      void list.refresh();
    }
  }

  function handleBack() {
    if (mutationRef.current || redemption.isProcessing) {
      return;
    }

    if (mode.type === 'edit') {
      setMode({ type: 'details', rewardId: mode.rewardId });
      return;
    }

    returnToList();
  }

  useScreenBack({
    enabled: isFocused && mode.type !== 'list' && !(isFormMode && formAvailable),
    onBack: handleBack,
    accessibilityLabel: 'Voltar para a loja',
  });

  async function handleToggleActive() {
    if (
      !familyId ||
      !selectedReward ||
      !canManage ||
      mutationRef.current
    ) {
      return;
    }

    const nextActive = !selectedReward.active;
    mutationRef.current = true;
    setMutating(true);

    try {
      await updateReward(familyId, selectedReward.id, { active: nextActive });
      setManageDialog(null);
      returnToList(true);
      toast.success(
        nextActive
          ? 'Recompensa ativada na loja!'
          : 'Recompensa desativada com sucesso.',
      );
    } catch (error) {
      setManageDialog(null);
      toast.error(getFriendlyApiErrorMessage(error));
    } finally {
      mutationRef.current = false;
      setMutating(false);
    }
  }

  async function handleDelete() {
    if (
      !familyId ||
      !selectedReward ||
      !canManage ||
      mutationRef.current
    ) {
      return;
    }

    mutationRef.current = true;
    setMutating(true);

    try {
      await deleteReward(familyId, selectedReward.id);
      setManageDialog(null);
      returnToList(true);
      toast.success('Recompensa excluída com sucesso.');
    } catch (error) {
      setManageDialog(null);
      toast.error(getFriendlyApiErrorMessage(error));
    } finally {
      mutationRef.current = false;
      setMutating(false);
    }
  }

  const redemptionConfirmDialog = (
    <ConfirmDialog
      visible={redemption.pendingReward !== null}
      title="Confirmar resgate?"
      message={
        redemption.pendingReward
          ? `Deseja pedir "${redemption.pendingReward.name}" por ${redemption.pendingReward.costPoints} pontos?\n\nOs pontos ficam reservados até o responsável aprovar. Se ele recusar, voltam para você.`
          : ''
      }
      confirmLabel="Resgatar"
      cancelLabel="Voltar"
      tone="gold"
      loading={redemption.isProcessing}
      onCancel={redemption.cancelPendingRequest}
      onConfirm={redemption.submitPendingRequest}
    />
  );

  if (!familyId) {
    return (
      <View style={styles.standaloneState}>
        <ErrorState
          title="Família não identificada"
          message="Volte para a tela inicial e selecione uma família."
        />
      </View>
    );
  }

  if (isFormMode && !canManage) {
    return (
      <View style={styles.standaloneState}>
        {permissions.isLoading ? (
          <LoadingState count={2} />
        ) : (
          <ErrorState
            message={
              permissions.errorMessage ??
              'Você não possui permissão para gerenciar recompensas.'
            }
            onRetry={() => void permissions.retry()}
          />
        )}

        <Button
          title="Voltar para a loja"
          variant="ghost"
          onPress={() => returnToList()}
        />
      </View>
    );
  }

  if (mode.type === 'create' && canManage) {
    return (
      <RewardForm
        key="create-reward"
        familyId={familyId}
        onCancel={() => returnToList()}
        onSaved={() => returnToList(true)}
      />
    );
  }

  if (mode.type === 'edit' && canManage && selectedReward) {
    return (
      <RewardForm
        key={selectedReward.id}
        familyId={familyId}
        reward={selectedReward}
        onCancel={() =>
          setMode({ type: 'details', rewardId: selectedReward.id })
        }
        onSaved={() => returnToList(true)}
      />
    );
  }

  if (mode.type === 'details' || mode.type === 'edit') {
    return (
      <>
        <ScreenScrollView
          style={styles.container}
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={
                list.isRefreshing || Boolean(childPoints?.isRefreshing)
              }
              colors={[Colors.primary]}
              tintColor={Colors.primary}
              onRefresh={() => {
                if (redemption.isProcessing) return;
                void refreshStore();
                if (permissions.errorMessage) {
                  void permissions.retry();
                }
              }}
            />
          }
        >
          {renderChildPoints()}

          {details.isLoading ? (
            <LoadingState count={2} />
          ) : !selectedReward ? (
            <View style={styles.stateStack}>
              <ErrorState
                message={details.errorMessage ?? 'Recompensa indisponível.'}
                onRetry={() => void details.retry()}
              />
              <Button
                title="Voltar para a loja"
                variant="ghost"
                onPress={() => returnToList()}
              />
            </View>
          ) : (
            <>
              {permissions.errorMessage ? (
                <ErrorState
                  message={permissions.errorMessage}
                  onRetry={() => void permissions.retry()}
                />
              ) : null}

              <RewardDetails
                reward={selectedReward}
                onRefreshImage={details.refreshImageUrl}
                onClose={handleBack}
                disabled={mutating || redemption.isProcessing}
                onEdit={
                  canManage
                    ? () =>
                        setMode({
                          type: 'edit',
                          rewardId: selectedReward.id,
                        })
                    : undefined
                }
                onToggleActive={
                  canManage ? () => setManageDialog('toggle') : undefined
                }
                onDelete={
                  canManage ? () => setManageDialog('delete') : undefined
                }
              />

              {!allowManagement ? (
                <RedemptionButton
                  blockedReason={redemption.getBlockedReason(selectedReward)}
                  disabled={redemption.isProcessing}
                  isProcessing={
                    redemption.processingRewardId === selectedReward.id
                  }
                  onPress={() => redemption.confirmRequest(selectedReward)}
                />
              ) : null}
            </>
          )}
        </ScreenScrollView>

        {redemptionConfirmDialog}

        <ConfirmDialog
          visible={manageDialog === 'toggle' && selectedReward !== null}
          title={
            selectedReward?.active
              ? 'Desativar recompensa?'
              : 'Ativar recompensa?'
          }
          message={
            selectedReward?.active
              ? 'A recompensa ficará oculta da loja das crianças, mas não será excluída.'
              : 'A recompensa voltará a aparecer na loja das crianças.'
          }
          confirmLabel={selectedReward?.active ? 'Desativar' : 'Ativar'}
          cancelLabel="Cancelar"
          tone="primary"
          loading={mutating}
          onCancel={() => setManageDialog(null)}
          onConfirm={() => void handleToggleActive()}
        />

        <ConfirmDialog
          visible={manageDialog === 'delete' && selectedReward !== null}
          title="Excluir recompensa?"
          message={
            selectedReward
              ? `A exclusão de "${selectedReward.name}" é definitiva. Se quiser apenas ocultar da loja, prefira desativar.`
              : ''
          }
          confirmLabel="Excluir"
          cancelLabel="Cancelar"
          tone="danger"
          loading={mutating}
          onCancel={() => setManageDialog(null)}
          onConfirm={() => void handleDelete()}
        />
      </>
    );
  }

  const childPointsValue = childPoints?.errorMessage
    ? null
    : (childPoints?.points ?? null);

  return (
    <>
      <ScreenScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={list.isRefreshing || Boolean(childPoints?.isRefreshing)}
            colors={[Colors.primary]}
            tintColor={Colors.primary}
            onRefresh={() => {
              if (redemption.isProcessing) return;
              void refreshStore();
              if (permissions.errorMessage) {
                void permissions.retry();
              }
            }}
          />
        }
      >
        <View style={styles.headerBlock}>
          <AppText variant="title">Loja de Recompensas</AppText>
          <AppText variant="body" color="textSecondary">
            {allowManagement
              ? 'Cadastre e gerencie as recompensas da família.'
              : 'Troque seus pontos por recompensas incríveis!'}
          </AppText>
        </View>

        {renderChildPoints()}

        {permissions.errorMessage ? (
          <ErrorState
            message={permissions.errorMessage}
            onRetry={() => void permissions.retry()}
          />
        ) : null}

        {canManage ? (
          <Button
            title="Nova recompensa"
            variant="primary"
            icon={APP_ICONS.add}
            haptic
            onPress={() => setMode({ type: 'create' })}
          />
        ) : null}

        {list.isLoading ? (
          <LoadingState count={3} />
        ) : list.errorMessage ? (
          <ErrorState
            message={list.errorMessage}
            onRetry={() => void list.retry()}
          />
        ) : list.rewards.length === 0 ? (
          <EmptyState
            icon={APP_ICONS.rewards}
            title="Nenhuma recompensa na loja"
            description={
              canManage
                ? 'Cadastre a primeira recompensa para motivar as crianças.'
                : 'As recompensas aparecerão aqui assim que forem criadas.'
            }
          />
        ) : (
          <View style={styles.list}>
            <SectionTitle
              title={
                list.rewards.length === 1
                  ? '1 recompensa'
                  : `${list.rewards.length} recompensas`
              }
            />

            {list.rewards.map((reward) => (
              <View key={reward.id} style={styles.rewardItem}>
                <RewardCard
                  reward={reward}
                  childPoints={allowManagement ? undefined : childPointsValue}
                  onPress={() => {
                    if (!redemption.isProcessing) {
                      setMode({ type: 'details', rewardId: reward.id });
                    }
                  }}
                  onRefreshImage={async () => {
                    const updated = await getRewardById(familyId, reward.id);
                    return updated.imageUrl;
                  }}
                />
              </View>
            ))}
          </View>
        )}
      </ScreenScrollView>

      {redemptionConfirmDialog}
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
  standaloneState: {
    flex: 1,
    backgroundColor: Colors.background,
    padding: Spacing.lg,
    justifyContent: 'center',
    gap: Spacing.md,
  },
  stateStack: {
    gap: Spacing.md,
  },
  headerBlock: {
    gap: Spacing.xxs,
  },
  list: {
    gap: Spacing.md,
  },
  rewardItem: {
    gap: Spacing.xs,
  },
});
