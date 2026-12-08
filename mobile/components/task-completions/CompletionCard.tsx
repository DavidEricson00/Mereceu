import { Ionicons } from '@expo/vector-icons';

import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Colors } from '@/constants/colors';

import type {
  TaskCompletionResponse,
} from '@/schemas/task-completion/task-completion-response.schema';

import {
  CompletionStatusBadge,
} from './CompletionStatusBadge';

import { CompletionProof } from './CompletionProof';

import { RemoteImage } from '@/components/RemoteImage';

interface CompletionCardProps {
  completion: TaskCompletionResponse;
  showChild?: boolean;
  disabled?: boolean;
  isProcessing?: boolean;

  onRefreshProof: () => Promise<string | null>;
  onRefreshChildPhoto?: () => Promise<string | null>;

  onApprove?: () => void;
  onReject?: () => void;
  onCancel?: () => void;
}

export function CompletionCard({
  completion,
  showChild = false,
  disabled = false,
  isProcessing = false,
  onRefreshProof,
  onRefreshChildPhoto,
  onApprove,
  onReject,
  onCancel,
}: CompletionCardProps) {
  const pending =
    completion.status === 'EM_ANALISE';

  const approved =
    completion.status === 'APROVADA';

  return (
    <View style={styles.card}>
      {showChild && (
        <View style={styles.childRow}>
          <View style={styles.avatar}>
            {completion.child.photoUrl ? (
              <RemoteImage
                imageUrl={completion.child.photoUrl}
                height={48}
                onRefreshUrl={onRefreshChildPhoto}
              />
            ) : (
              <Ionicons
                name="person-outline"
                size={24}
                color={Colors.primary}
              />
            )}
          </View>

          <View style={styles.childInfo}>
            <Text style={styles.childName}>
              {completion.child.name}
            </Text>

            <Text style={styles.secondaryText}>
              @{completion.child.username}
            </Text>
          </View>
        </View>
      )}

      <CompletionStatusBadge
        status={completion.status}
      />

      <Text style={styles.title}>
        {completion.task.title}
      </Text>

      <View style={styles.infoRow}>
        <Ionicons
          name="star-outline"
          size={20}
          color={Colors.primary}
        />

        <Text style={styles.points}>
          {completion.task.points}{' '}
          {approved
            ? 'pontos ganhos'
            : 'pontos da tarefa'}
        </Text>
      </View>

      <View style={styles.infoRow}>
        <Ionicons
          name="calendar-outline"
          size={18}
          color={Colors.textGray}
        />

        <Text style={styles.secondaryText}>
          Enviada em{' '}
          {completion.completedAt.toLocaleString('pt-BR')}
        </Text>
      </View>

      {completion.reviewedAt && (
        <Text style={styles.secondaryText}>
          Revisada em{' '}
          {completion.reviewedAt.toLocaleString('pt-BR')}
        </Text>
      )}

      <CompletionProof
        proofUrl={completion.proofUrl}
        onRefreshUrl={onRefreshProof}
      />

      {completion.status === 'RECUSADA' && (
        <Text style={styles.rejectedText}>
          Nenhum ponto foi creditado.
        </Text>
      )}

      {pending && isProcessing && (
        <View style={styles.processing}>
          <ActivityIndicator color={Colors.primary} />

          <Text style={styles.secondaryText}>
            Processando...
          </Text>
        </View>
      )}

      {pending && onApprove && onReject && (
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            disabled={disabled || isProcessing}
            onPress={onReject}
            style={[
              styles.button,
              styles.rejectButton,
              (disabled || isProcessing) &&
                styles.disabled,
            ]}
          >
            <Text style={styles.rejectText}>
              Recusar
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            disabled={disabled || isProcessing}
            onPress={onApprove}
            style={[
              styles.button,
              styles.approveButton,
              (disabled || isProcessing) &&
                styles.disabled,
            ]}
          >
            <Text style={styles.approveText}>
              Aprovar
            </Text>
          </Pressable>
        </View>
      )}

      {pending && onCancel && (
        <Pressable
          accessibilityRole="button"
          disabled={disabled || isProcessing}
          onPress={onCancel}
          style={[
            styles.button,
            styles.rejectButton,
            (disabled || isProcessing) &&
              styles.disabled,
          ]}
        >
          <Text style={styles.rejectText}>
            Cancelar envio
          </Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 16,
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
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
  },

  childInfo: {
    flex: 1,
    gap: 3,
  },

  childName: {
    color: Colors.textDark,
    fontSize: 16,
    fontWeight: '700',
  },

  title: {
    color: Colors.textDark,
    fontSize: 19,
    fontWeight: '700',
  },

  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  points: {
    color: Colors.primary,
    fontSize: 15,
    fontWeight: '700',
  },

  secondaryText: {
    color: Colors.textGray,
    fontSize: 13,
  },

  rejectedText: {
    color: '#B42318',
    fontSize: 14,
  },

  processing: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  actions: {
    flexDirection: 'row',
    gap: 10,
  },

  button: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 46,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },

  approveButton: {
    backgroundColor: Colors.primary,
  },

  approveText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },

  rejectButton: {
    borderWidth: 1,
    borderColor: '#B42318',
    backgroundColor: '#FFFFFF',
  },

  rejectText: {
    color: '#B42318',
    fontSize: 14,
    fontWeight: '700',
  },

  disabled: {
    opacity: 0.5,
  },
});