import { useEffect, useState } from 'react';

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

import { Ionicons } from '@expo/vector-icons';

import {
  RedemptionCard,
} from '@/components/reward-redemptions/RedemptionCard';

import { getRewardById, getRewards } from '@/services/rewardService';

import { Colors } from '@/constants/colors';

import {
  useRewardPermissions,
} from '@/hooks/use-reward-permissions';

import {
  useRewardRedemptions,
} from '@/hooks/use-reward-redemptions';

import {
  useRewardRedemptionActions,
} from '@/hooks/use-reward-redemption-actions';

import type {
  RewardRedemptionResponse,
} from '@/schemas/reward-redemption/reward-redemption-response.schema';

import {
  refreshRedemptionChildPhoto,
} from '@/services/rewardRedemptionService';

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

export function RewardRedemptionsScreen(
  props: RewardRedemptionsScreenProps,
) {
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
  const isResponsible =
    role === 'responsible';

  const permissions =
    useRewardPermissions();

  const actions =
    useRewardRedemptionActions();

  const hasPermission =
    !permissions.isLoading &&
    !permissions.errorMessage &&
    (
      isResponsible
        ? permissions.canReview
        : permissions.canRedeem &&
          Boolean(childId)
    );

  const list = useRewardRedemptions(
    familyId,
    isResponsible
      ? { status: 'PENDENTE' }
      : { childId },
    hasPermission,
  );

  const visibleRedemptions =
    list.redemptions
      .filter((redemption) =>
        isResponsible
          ? redemption.status === 'PENDENTE'
          : redemption.child.id === childId,
      )
      .sort(
        (a, b) =>
          b.createdAt.getTime() -
          a.createdAt.getTime(),
      );

  const [rewardImages, setRewardImages] = useState<Record<string, string | null>>({});

  useEffect(() => {
    let active = true;

    if (!familyId || !hasPermission || isResponsible || list.isLoading || list.isRefreshing) {
      return;
    }

    if (!list.redemptions.some((item) => item.rewardId !== null)) {
      setRewardImages({});
      return;
    }

    void getRewards(familyId)
      .then((rewards) => {
        if (active) {
          setRewardImages(Object.fromEntries(
            rewards.map((reward) => [reward.id, reward.imageUrl]),
          ));
        }
      })
      .catch(() => {
        if (active) setRewardImages({});
      });

    return () => { active = false; };
  }, [familyId, hasPermission, isResponsible, list.redemptions, list.isLoading, list.isRefreshing]);

  const busy =
    actions.isProcessing ||
    list.isRefreshing ||
    list.isLoading;

  async function refreshData() {
    await Promise.all([
      list.refresh(),
      onRefreshPoints?.(),
    ]);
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
          ? await actions.approve(
              familyId,
              redemption.id,
              async () => {
                await list.refresh();
              },
            )
          : await actions.reject(
              familyId,
              redemption.id,
              async () => {
                await list.refresh();
              },
            );

      if (!result) {
        return;
      }

      Alert.alert(
        action === 'approve'
          ? 'Resgate aprovado'
          : 'Resgate recusado',

        action === 'approve'
          ? 'Resgate confirmado. Os pontos já foram descontados na solicitação.'
          : 'Resgate recusado. Os pontos são devolvidos à criança caso ela ainda pertença à família.',
      );
    } catch (error) {
      if (
        shouldRefreshAfterRedemptionError(
          error,
        )
      ) {
        await list.refresh();
      }

      Alert.alert(
        'Não foi possível concluir a operação',
        getRewardRedemptionErrorMessage(
          error,
          action,
        ),
      );
    }
  }

  function confirmAction(
    redemption: RewardRedemptionResponse,
    action: 'approve' | 'reject',
  ) {
    if (busy || !hasPermission) {
      return;
    }

    const approving =
      action === 'approve';

    Alert.alert(
      approving
        ? 'Aprovar resgate?'
        : 'Recusar resgate?',

      approving
        ? `Confirmar o resgate de "${redemption.rewardName}" solicitado por ${redemption.child.name}? Os ${redemption.costPoints} pontos já foram descontados.`
        : `Recusar o resgate de "${redemption.rewardName}"? Os ${redemption.costPoints} pontos serão devolvidos se a criança ainda pertencer à família.`,

      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: approving
            ? 'Aprovar'
            : 'Recusar',

          style: approving
            ? 'default'
            : 'destructive',

          onPress: () =>
            void handleAction(
              redemption,
              action,
            ),
        },
      ],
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
            isRefreshingPoints
          }
          colors={[Colors.primary]}
          tintColor={Colors.primary}
          onRefresh={() => {
            if (
              permissions.errorMessage ||
              !hasPermission
            ) {
              void permissions.retry();
            }

            void refreshData();
          }}
        />
      }
    >
      <Text style={styles.title}>
        {isResponsible
          ? 'Resgates pendentes'
          : 'Meus resgates'}
      </Text>

      <Text style={styles.description}>
        {isResponsible
          ? 'Analise as solicitações de recompensas das crianças da família.'
          : 'Acompanhe suas solicitações de recompensas e o resultado das aprovações.'}
      </Text>

      {!familyId ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>
            Família não identificada.
          </Text>
        </View>
      ) : permissions.isLoading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator
            color={Colors.primary}
            size="large"
          />

          <Text style={styles.description}>
            Verificando permissões...
          </Text>
        </View>
      ) : !hasPermission ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>
            {permissions.errorMessage ??
              'Você não possui permissão para acessar estes resgates.'}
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
        </View>
      ) : list.isLoading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator
            size="large"
            color={Colors.primary}
          />

          <Text style={styles.description}>
            Carregando resgates...
          </Text>
        </View>
      ) : list.errorMessage ? (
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
      ) : visibleRedemptions.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons
            name="gift-outline"
            size={48}
            color={Colors.textGray}
          />

          <Text style={styles.emptyTitle}>
            {isResponsible
              ? 'Nenhum resgate pendente'
              : 'Nenhum resgate solicitado'}
          </Text>

          <Text style={styles.emptyText}>
            {isResponsible
              ? 'As novas solicitações aparecerão aqui.'
              : 'Visite a loja para solicitar suas recompensas.'}
          </Text>
        </View>
      ) : (
        visibleRedemptions.map(
          (redemption) => (
            <RedemptionCard
              key={redemption.id}
              redemption={redemption}
              showChild={isResponsible}
              rewardImageUrl={
                redemption.rewardId
                  ? rewardImages[redemption.rewardId] ?? null
                  : null
              }
              onRefreshRewardImage={
                familyId && redemption.rewardId
                  ? async () => {
                      const reward = await getRewardById(familyId, redemption.rewardId!);
                      return reward.imageUrl;
                    }
                  : undefined
              }
              disabled={busy}
              isProcessing={
                actions.processing?.targetId ===
                redemption.id
              }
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
                  ? () =>
                      confirmAction(
                        redemption,
                        'approve',
                      )
                  : undefined
              }
              onReject={
                isResponsible
                  ? () =>
                      confirmAction(
                        redemption,
                        'reject',
                      )
                  : undefined
              }
            />
          ),
        )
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
    padding: 20,
    paddingBottom: 32,
    gap: 16,
  },

  title: {
    fontSize: 25,
    fontWeight: '700',
    color: Colors.textDark,
  },

  description: {
    fontSize: 14,
    lineHeight: 21,
    color: Colors.textGray,
  },

  loadingBox: {
    padding: 28,
    alignItems: 'center',
    gap: 12,
  },

  errorBox: {
    backgroundColor: '#FFF1F0',
    padding: 16,
    borderRadius: 14,
    gap: 12,
  },

  errorText: {
    color: '#B42318',
    fontSize: 14,
    lineHeight: 21,
  },

  retryButton: {
    backgroundColor: Colors.primary,
    borderRadius: 24,
    padding: 13,
    alignItems: 'center',
  },

  retryText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },

  emptyBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 18,
    padding: 28,
    alignItems: 'center',
    gap: 12,
  },

  emptyTitle: {
    color: Colors.textDark,
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },

  emptyText: {
    color: Colors.textGray,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
});
