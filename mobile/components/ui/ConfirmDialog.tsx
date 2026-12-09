import { Ionicons } from '@expo/vector-icons';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import {
  APP_ICONS,
  Colors,
  IconSize,
  Radius,
  Shadows,
  Spacing,
} from '@/constants/theme';

export interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'primary' | 'danger' | 'gold';
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  tone = 'primary',
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const iconName =
    tone === 'danger'
      ? APP_ICONS.warning
      : tone === 'gold'
        ? APP_ICONS.points
        : APP_ICONS.info;

  const iconColor =
    tone === 'danger'
      ? Colors.danger
      : tone === 'gold'
        ? Colors.goldDark
        : Colors.primary;

  const iconBg =
    tone === 'danger'
      ? Colors.dangerSoft
      : tone === 'gold'
        ? Colors.goldSoft
        : Colors.primarySoft;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!loading) {
          onCancel();
        }
      }}
    >
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => {
            if (!loading) {
              onCancel();
            }
          }}
        />

        <View style={styles.dialog} accessibilityViewIsModal>
          <View style={[styles.iconCircle, { backgroundColor: iconBg }]}>
            <Ionicons name={iconName} size={IconSize.lg} color={iconColor} />
          </View>

          <AppText variant="subtitle" style={styles.title}>
            {title}
          </AppText>

          <AppText variant="body" color="textSecondary" style={styles.message}>
            {message}
          </AppText>

          <View style={styles.actions}>
            <Button
              title={cancelLabel}
              variant="secondary"
              onPress={onCancel}
              disabled={loading}
              style={styles.actionButton}
            />
            <Button
              title={confirmLabel}
              variant={tone === 'danger' ? 'danger' : tone === 'gold' ? 'gold' : 'primary'}
              onPress={onConfirm}
              loading={loading}
              haptic
              style={styles.actionButton}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: Colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  dialog: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: Colors.surface,
    borderRadius: Radius.xxl,
    borderCurve: 'continuous',
    padding: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.sm,
    boxShadow: Shadows.overlay,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xxs,
  },
  title: {
    textAlign: 'center',
  },
  message: {
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
    width: '100%',
  },
  actionButton: {
    flex: 1,
  },
});
