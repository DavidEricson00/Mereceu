import { Ionicons } from '@expo/vector-icons';

import {
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  RedemptionStatusBadge,
} from '@/components/reward-redemptions/RedemptionStatusBadge';

import { RemoteImage } from '@/components/RemoteImage';

import { Colors } from '@/constants/colors';

import type {
  RewardRedemptionResponse,
} from '@/schemas/reward-redemption/reward-redemption-response.schema';

interface RedemptionCardProps {
  redemption: RewardRedemptionResponse;
  showChild?: boolean;
  rewardImageUrl?: string | null;
  onRefreshRewardImage?: () => Promise<string | null>;
  disabled?: boolean;
  isProcessing?: boolean;
  onRefreshChildPhoto?: () =>
    Promise<string | null>;
  onApprove?: () => void;
  onReject?: () => void;
}

function ChildAvatar({
  photoUrl,
  onRefresh,
}: {
  photoUrl: string | null;
  onRefresh?: () => Promise<string | null>;
}) {
  const [uri, setUri] =
    useState<string | null>(photoUrl);

  const attemptedRef = useRef(false);
  const requestIdRef = useRef(0);

  useEffect(() => {
    attemptedRef.current = false;
    setUri(photoUrl);

    return () => {
      requestIdRef.current += 1;
    };
  }, [photoUrl]);

  async function handleError() {
    if (
      attemptedRef.current ||
      !onRefresh
    ) {
      setUri(null);
      return;
    }

    attemptedRef.current = true;

    const requestId =
      ++requestIdRef.current;

    try {
      const updated = await onRefresh();

      if (
        requestId !== requestIdRef.current
      ) {
        return;
      }

      setUri(
        updated && updated !== uri
          ? updated
          : null,
      );
    } catch {
      if (
        requestId === requestIdRef.current
      ) {
        setUri(null);
      }
    }
  }

  if (!uri) {
    return (
      <View style={styles.avatarPlaceholder}>
        <Ionicons
          name="person-outline"
          size={24}
          color={Colors.textGray}
        />
      </View>
    );
  }

  return (
    <Image
      source={{ uri }}
      style={styles.avatar}
      onError={() => void handleError()}
    />
  );
}

function formatDate(date: Date): string {
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function RedemptionCard({
  redemption,
  showChild = false,
  rewardImageUrl = null,
  onRefreshRewardImage,
  disabled = false,
  isProcessing = false,
  onRefreshChildPhoto,
  onApprove,
  onReject,
}: RedemptionCardProps) {
  const pending =
    redemption.status === 'PENDENTE';

  const actionsDisabled =
    disabled || isProcessing;

  const canReview =
    pending &&
    Boolean(onApprove || onReject);

  const pointsLabel =
    redemption.costPoints === 1
      ? 'ponto'
      : 'pontos';

  return (
    <View style={styles.card}>
      {showChild ? (
        <View style={styles.childRow}>
          <ChildAvatar
            photoUrl={
              redemption.child.photoUrl
            }
            onRefresh={
              onRefreshChildPhoto
            }
          />

          <View style={styles.childInfo}>
            <Text style={styles.childLabel}>
              Solicitado por
            </Text>

            <Text style={styles.childName}>
              {redemption.child.name}
            </Text>
          </View>
        </View>
      ) : rewardImageUrl ? (
        <RemoteImage
          imageUrl={rewardImageUrl}
          height={100}
          onRefreshUrl={onRefreshRewardImage}
        />
      ) : (
        <View style={styles.rewardPlaceholder}>
          <Ionicons
            name="gift-outline"
            size={40}
            color={Colors.textGray}
          />
        </View>
      )}

      <Text style={styles.rewardName}>
        {redemption.rewardName}
      </Text>

      {redemption.rewardId === null && (
        <Text style={styles.deletedReward}>
          Recompensa excluída da loja
        </Text>
      )}

      <View style={styles.pointsRow}>
        <Ionicons
          name="star-outline"
          size={21}
          color="#986900"
        />

        <Text style={styles.points}>
          {redemption.costPoints}{' '}
          {pointsLabel}
        </Text>
      </View>

      <RedemptionStatusBadge
        status={redemption.status}
      />

      <View style={styles.dateRow}>
        <Ionicons
          name="calendar-outline"
          size={17}
          color={Colors.textGray}
        />

        <Text style={styles.date}>
          Solicitado em{' '}
          {formatDate(redemption.createdAt)}
        </Text>
      </View>

      {redemption.approvedAt && (
        <Text style={styles.date}>
          Decisão em{' '}
          {formatDate(redemption.approvedAt)}
        </Text>
      )}

      {pending && !showChild && (
        <View style={styles.pendingBox}>
          <Text style={styles.pendingText}>
            Os pontos ficam reservados até o
            responsável decidir. Se ele recusar,
            voltam para você.
          </Text>
        </View>
      )}

      {redemption.status === 'APROVADO' && (
        <Text style={styles.approvedText}>
          Resgate confirmado.
        </Text>
      )}

      {redemption.status === 'RECUSADO' && (
        <Text style={styles.rejectedText}>
          Resgate recusado.
        </Text>
      )}

      {isProcessing && (
        <View style={styles.processingRow}>
          <ActivityIndicator
            color={Colors.primary}
          />

          <Text style={styles.date}>
            Processando resgate...
          </Text>
        </View>
      )}

      {canReview && (
        <View style={styles.actions}>
          {onApprove && (
            <Pressable
              style={[
                styles.approveButton,
                actionsDisabled &&
                  styles.disabled,
              ]}
              onPress={onApprove}
              disabled={actionsDisabled}
              accessibilityRole="button"
            >
              <Ionicons
                name="checkmark-circle-outline"
                size={21}
                color="#FFFFFF"
              />

              <Text style={styles.approveText}>
                Aprovar
              </Text>
            </Pressable>
          )}

          {onReject && (
            <Pressable
              style={[
                styles.rejectButton,
                actionsDisabled &&
                  styles.disabled,
              ]}
              onPress={onReject}
              disabled={actionsDisabled}
              accessibilityRole="button"
            >
              <Ionicons
                name="close-circle-outline"
                size={21}
                color="#B42318"
              />

              <Text style={styles.rejectText}>
                Recusar
              </Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 18,
    padding: 16,
    gap: 12,
  },

  childRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E8EDF8',
  },

  avatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E8EDF8',
    alignItems: 'center',
    justifyContent: 'center',
  },

  childInfo: {
    flex: 1,
    gap: 3,
  },

  childLabel: {
    color: Colors.textGray,
    fontSize: 12,
  },

  childName: {
    color: Colors.textDark,
    fontSize: 16,
    fontWeight: '700',
  },

  rewardPlaceholder: {
    height: 100,
    backgroundColor: '#E8EDF8',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  rewardName: {
    color: Colors.textDark,
    fontSize: 19,
    fontWeight: '700',
  },

  deletedReward: {
    color: Colors.textGray,
    fontSize: 12,
    fontStyle: 'italic',
  },

  pointsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },

  points: {
    color: '#986900',
    fontSize: 17,
    fontWeight: '700',
  },

  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },

  date: {
    color: Colors.textGray,
    fontSize: 13,
    lineHeight: 19,
    flexShrink: 1,
  },

  pendingBox: {
    backgroundColor: '#FFF5D6',
    borderRadius: 12,
    padding: 12,
  },

  pendingText: {
    color: '#805900',
    fontSize: 13,
    lineHeight: 20,
  },

  approvedText: {
    color: '#216E39',
    fontSize: 13,
    fontWeight: '600',
  },

  rejectedText: {
    color: '#B42318',
    fontSize: 13,
    fontWeight: '600',
  },

  processingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  actions: {
    borderTopWidth: 1,
    borderTopColor: '#E8EDF8',
    paddingTop: 12,
    gap: 10,
  },

  approveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    borderRadius: 28,
    padding: 13,
    gap: 8,
  },

  approveText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },

  rejectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#B42318',
    borderRadius: 28,
    padding: 13,
    gap: 8,
  },

  rejectText: {
    color: '#B42318',
    fontSize: 15,
    fontWeight: '700',
  },

  disabled: {
    opacity: 0.5,
  },
});
