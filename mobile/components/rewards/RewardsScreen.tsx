import { Ionicons } from '@expo/vector-icons';
import { useIsFocused } from '@react-navigation/native';
import { useEffect, useRef, useState } from 'react';

import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { RewardCard } from '@/components/rewards/RewardCard';
import { RewardDetails } from '@/components/rewards/RewardDetails';
import { RewardForm } from '@/components/rewards/RewardForm';

import { Colors } from '@/constants/colors';
import { ApiError } from '@/errors/ApiError';

import { useFamilyRewards } from '@/hooks/use-family-rewards';
import { useRewardDetails } from '@/hooks/use-reward-details';
import { useRewardPermissions } from '@/hooks/use-reward-permissions';
import { useScreenBack } from '@/hooks/use-screen-back';

import type {
  useChildPoints,
} from '@/hooks/use-child-points';

import ChildPointsCard from '@/components/ChildPointsCard';

import {
  RedemptionButton,
} from '@/components/reward-redemptions/RedemptionButton';

import {
  useRewardRequest,
} from '@/hooks/use-reward-request';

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
  const isFocused = useIsFocused();

  const [mode, setMode] =
    useState<ScreenMode>({
      type: 'list',
    });

  const [mutating, setMutating] =
    useState(false);

  const mutationRef = useRef(false);

  const permissions = useRewardPermissions();

  const canManage =
    allowManagement &&
    permissions.canManage &&
    !permissions.isLoading &&
    !permissions.errorMessage;

  const list = useFamilyRewards(
    familyId,
    canManage,
  );

  const selectedRewardId =
    mode.type === 'details' ||
    mode.type === 'edit'
      ? mode.rewardId
      : undefined;

  const details = useRewardDetails(
    familyId,
    selectedRewardId,
  );

  const canRedeem =
    !allowManagement &&
    permissions.canRedeem &&
    !permissions.isLoading &&
    !permissions.errorMessage;

  async function refreshStore() {
    await Promise.all([
      list.refresh(),
      childPoints?.refresh(),
      selectedRewardId
        ? details.retry()
        : Promise.resolve(),
    ]);
  }

  const redemption = useRewardRequest({
    familyId,
    canRedeem,

    points: childPoints?.errorMessage
      ? null
      : childPoints?.points ?? null,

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
    const returnedToScreen =
        isFocused && !wasFocusedRef.current;

    wasFocusedRef.current = isFocused;

    if (returnedToScreen && mode.type === 'details') {
        void retryDetails();
    }
    }, [isFocused, mode.type, retryDetails]);

  const selectedReward =
    details.reward &&
    (canManage || details.reward.active)
      ? details.reward
      : null;

  const isFormMode =
    mode.type === 'create' ||
    mode.type === 'edit';

  const formAvailable =
    canManage &&
    Boolean(familyId) &&
    (
      mode.type === 'create' ||
      (
        mode.type === 'edit' &&
        Boolean(selectedReward)
      )
    );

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

  function returnToList(
    refreshList = false,
  ) {
    setMode({ type: 'list' });

    if (refreshList) {
      void list.refresh();
    }
  }

  function handleBack() {
    if (
      mutationRef.current ||
      redemption.isProcessing
    ) {
      return;
  }

    if (mode.type === 'edit') {
      setMode({
        type: 'details',
        rewardId: mode.rewardId,
      });

      return;
    }

    returnToList();
  }

  useScreenBack({
    enabled:
      isFocused &&
      mode.type !== 'list' &&
      !(isFormMode && formAvailable),

    onBack: handleBack,

    accessibilityLabel:
      'Voltar para a loja',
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

    const nextActive =
      !selectedReward.active;

    mutationRef.current = true;
    setMutating(true);

    try {
      await updateReward(
        familyId,
        selectedReward.id,
        {
          active: nextActive,
        },
      );

      returnToList(true);

      Alert.alert(
        'Sucesso',
        nextActive
          ? 'Recompensa ativada com sucesso.'
          : 'Recompensa desativada com sucesso.',
      );
    } catch (error) {
      Alert.alert(
        'Não foi possível atualizar',
        ApiError.from(error).displayMessage,
      );
    } finally {
      mutationRef.current = false;
      setMutating(false);
    }
  }

  function confirmToggleActive() {
    if (
      !selectedReward ||
      !canManage ||
      mutationRef.current
    ) {
      return;
    }

    const active = selectedReward.active;

    Alert.alert(
      active
        ? 'Desativar recompensa?'
        : 'Ativar recompensa?',

      active
        ? 'A recompensa ficará oculta da loja das crianças, mas não será excluída.'
        : 'A recompensa ficará novamente visível na loja das crianças.',

      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: active
            ? 'Desativar'
            : 'Ativar',

          onPress: () =>
            void handleToggleActive(),
        },
      ],
    );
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
      await deleteReward(
        familyId,
        selectedReward.id,
      );

      returnToList(true);

      Alert.alert(
        'Sucesso',
        'Recompensa excluída com sucesso.',
      );
    } catch (error) {
      Alert.alert(
        'Não foi possível excluir',
        ApiError.from(error).displayMessage,
      );
    } finally {
      mutationRef.current = false;
      setMutating(false);
    }
  }

  function confirmDelete() {
    if (
      !selectedReward ||
      !canManage ||
      mutationRef.current
    ) {
      return;
    }

    Alert.alert(
      'Excluir recompensa?',

      `A exclusão de "${selectedReward.name}" é definitiva. Os registros de resgates associados também poderão ser excluídos.\n\nSe deseja apenas ocultar a recompensa da loja das crianças, prefira desativá-la.`,

      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Excluir',
          style: 'destructive',

          onPress: () =>
            void handleDelete(),
        },
      ],
    );
  }

  if (!familyId) {
    return (
      <View style={styles.centered}>
        <Ionicons
          name="alert-circle-outline"
          size={40}
          color={Colors.textGray}
        />

        <Text style={styles.errorText}>
          Família não identificada.
        </Text>
      </View>
    );
  }

  if (isFormMode && !canManage) {
    return (
      <View style={styles.centered}>
        {permissions.isLoading ? (
          <>
            <ActivityIndicator
              size="large"
              color={Colors.primary}
            />

            <Text style={styles.description}>
              Verificando permissões...
            </Text>
          </>
        ) : (
          <>
            <Text style={styles.errorText}>
              {permissions.errorMessage ??
                'Você não possui permissão para gerenciar recompensas.'}
            </Text>

            <Pressable
              style={styles.retryButton}
              onPress={() =>
                void permissions.retry()
              }
            >
              <Text style={styles.retryText}>
                Tentar novamente
              </Text>
            </Pressable>
          </>
        )}

        <Pressable
          style={styles.backButton}
          onPress={() => returnToList()}
        >
          <Text style={styles.backText}>
            Voltar para a loja
          </Text>
        </Pressable>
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

  if (
    mode.type === 'edit' &&
    canManage &&
    selectedReward
  ) {
    return (
      <RewardForm
        key={selectedReward.id}
        familyId={familyId}
        reward={selectedReward}
        onCancel={() =>
          setMode({
            type: 'details',
            rewardId: selectedReward.id,
          })
        }
        onSaved={() => returnToList(true)}
      />
    );
  }

  if (
    mode.type === 'details' ||
    mode.type === 'edit'
  ) {
    return (
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={
            list.isRefreshing ||
            Boolean(childPoints?.isRefreshing)
          }
          colors={[Colors.primary]}
          tintColor={Colors.primary}
          onRefresh={() => {
            if (redemption.isProcessing) {
              return;
            }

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
          <View style={styles.loadingBox}>
            <ActivityIndicator
              size="large"
              color={Colors.primary}
            />

            <Text style={styles.description}>
              Carregando recompensa...
            </Text>
          </View>
        ) : !selectedReward ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>
              {details.errorMessage ??
                'Recompensa indisponível.'}
            </Text>

            <Pressable
              style={styles.retryButton}
              onPress={() =>
                void details.retry()
              }
            >
              <Text style={styles.retryText}>
                Tentar novamente
              </Text>
            </Pressable>

            <Pressable
              style={styles.backButton}
              onPress={() => returnToList()}
            >
              <Text style={styles.backText}>
                Voltar para a loja
              </Text>
            </Pressable>
          </View>
        ) : (
          <>
            {permissions.errorMessage && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>
                    {permissions.errorMessage}
                  </Text>

                  <Pressable
                    style={styles.retryButton}
                    onPress={() =>
                      void permissions.retry()
                    }
                  >
                    <Text style={styles.retryText}>
                      Verificar permissões
                    </Text>
                  </Pressable>
                </View>
              )}

            {mutating && (
              <View style={styles.loadingBox}>
                <ActivityIndicator
                  color={Colors.primary}
                />

                <Text style={styles.description}>
                  Atualizando recompensa...
                </Text>
              </View>
            )}

            <RewardDetails
              reward={selectedReward}
              onRefreshImage={
                details.refreshImageUrl
              }
              onClose={handleBack}
              disabled={mutating || redemption.isProcessing}

              onEdit={
                canManage
                  ? () =>
                      setMode({
                        type: 'edit',
                        rewardId:
                          selectedReward.id,
                      })
                  : undefined
              }

              onToggleActive={
                canManage
                  ? confirmToggleActive
                  : undefined
              }

              onDelete={
                canManage
                  ? confirmDelete
                  : undefined
              }
            />
            {!allowManagement && (
              <RedemptionButton
                blockedReason={redemption.getBlockedReason(selectedReward)}
                disabled={redemption.isProcessing}
                isProcessing={redemption.processingRewardId === selectedReward.id}
                onPress={() => redemption.confirmRequest(selectedReward)}
              />
            )}
          </>
        )}
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}

      refreshControl={
        <RefreshControl
          refreshing={
            list.isRefreshing ||
            Boolean(childPoints?.isRefreshing)
          }
          colors={[Colors.primary]}
          tintColor={Colors.primary}
          onRefresh={() => {
            if (redemption.isProcessing) {
              return;
            }

            void refreshStore();

            if (permissions.errorMessage) {
              void permissions.retry();
            }
          }}
        />
      }
    >
      <Text style={styles.title}>
        Loja
      </Text>
      {renderChildPoints()}

      <Text style={styles.description}>
        {allowManagement
          ? 'Gerencie as recompensas disponíveis para sua família.'
          : 'Conheça as recompensas disponíveis na sua família.'}
      </Text>

      {permissions.isLoading && (
          <View style={styles.loadingBox}>
            <ActivityIndicator
              color={Colors.primary}
            />

            <Text style={styles.description}>
              Verificando permissões...
            </Text>
          </View>
        )}

      {permissions.errorMessage && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>
              {permissions.errorMessage}
            </Text>

            <Pressable
              style={styles.retryButton}
              onPress={() =>
                void permissions.retry()
              }
            >
              <Text style={styles.retryText}>
                Verificar permissões
              </Text>
            </Pressable>
          </View>
        )}

      {canManage && (
        <Pressable
          style={styles.createButton}
          onPress={() =>
            setMode({ type: 'create' })
          }
          accessibilityRole="button"
        >
          <Ionicons
            name="add-circle-outline"
            size={23}
            color="#FFFFFF"
          />

          <Text style={styles.createText}>
            Nova recompensa
          </Text>
        </Pressable>
      )}

      {list.isLoading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator
            size="large"
            color={Colors.primary}
          />

          <Text style={styles.description}>
            Carregando recompensas...
          </Text>
        </View>
      ) : (
        <>
          {list.errorMessage && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>
                {list.errorMessage}
              </Text>

              <Pressable
                style={styles.retryButton}
                onPress={() =>
                  void list.retry()
                }
              >
                <Text style={styles.retryText}>
                  Tentar novamente
                </Text>
              </Pressable>
            </View>
          )}

          {list.rewards.length === 0 &&
            !list.errorMessage && (
              <View style={styles.emptyBox}>
                <Ionicons
                  name="gift-outline"
                  size={48}
                  color={Colors.textGray}
                />

                <Text style={styles.emptyTitle}>
                  Nenhuma recompensa disponível
                </Text>

                <Text style={styles.emptyText}>
                  {canManage
                    ? 'Cadastre a primeira recompensa da sua família.'
                    : 'As recompensas disponíveis aparecerão aqui.'}
                </Text>
              </View>
            )}

          {list.rewards.length > 0 && (
            <>
              <Text style={styles.count}>
                {list.rewards.length}{' '}
                {list.rewards.length === 1
                  ? 'recompensa'
                  : 'recompensas'}
              </Text>

              {list.rewards.map((reward) => (
                <View key={reward.id} style={{ gap: 8 }}>
                <RewardCard
                  reward={reward}

                  onPress={() => {
                    if (!redemption.isProcessing) {
                      setMode({ type: 'details', rewardId: reward.id });
                    }
                  }}

                  onRefreshImage={async () => {
                    const updated =
                      await getRewardById(
                        familyId,
                        reward.id,
                      );

                    return updated.imageUrl;
                  }}
                />
                {!allowManagement && (
                  <RedemptionButton
                    blockedReason={redemption.getBlockedReason(reward)}
                    disabled={redemption.isProcessing}
                    isProcessing={redemption.processingRewardId === reward.id}
                    onPress={() => redemption.confirmRequest(reward)}
                  />
                )}
                </View>
              ))}
            </>
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },

  content: {
    padding: 24,
    paddingBottom: 48,
    gap: 18,
  },

  centered: {
    flex: 1,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    gap: 16,
  },

  title: {
    color: Colors.textDark,
    fontSize: 26,
    fontWeight: '700',
  },

  description: {
    color: Colors.textGray,
    fontSize: 14,
    lineHeight: 21,
  },

  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    borderRadius: 28,
    padding: 15,
    gap: 9,
  },

  createText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },

  loadingBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
    gap: 12,
  },

  errorBox: {
    backgroundColor: '#FFF1F0',
    borderRadius: 14,
    padding: 16,
    gap: 12,
  },

  errorText: {
    color: '#B42318',
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },

  retryButton: {
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: 24,
    paddingVertical: 12,
    paddingHorizontal: 18,
    alignItems: 'center',
  },

  retryText: {
    color: Colors.primary,
    fontWeight: '600',
    fontSize: 14,
  },

  backButton: {
    padding: 12,
    alignItems: 'center',
  },

  backText: {
    color: Colors.textGray,
    fontWeight: '600',
    fontSize: 14,
  },

  emptyBox: {
    backgroundColor: '#FFFFFF',
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: 18,
    padding: 28,
    alignItems: 'center',
    gap: 12,
  },

  emptyTitle: {
    color: Colors.textDark,
    fontSize: 17,
    fontWeight: '600',
    textAlign: 'center',
  },

  emptyText: {
    color: Colors.textGray,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },

  count: {
    color: Colors.textGray,
    fontSize: 13,
    fontWeight: '600',
  },
});