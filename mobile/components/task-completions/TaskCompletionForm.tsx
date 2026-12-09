import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ImageUploadField } from '@/components/ImageUploadField';
import { AppText, Button, Card } from '@/components/ui';
import { APP_ICONS, Colors, IconSize, Radius, Spacing } from '@/constants/theme';
import type { UploadImage } from '@/types/upload';

interface TaskCompletionFormProps {
  requiredProof: boolean;
  blockedReason: string | null;
  isSubmitting: boolean;
  disabled?: boolean;
  errorMessage?: string | null;

  onSubmit: (proof?: UploadImage) => void;
}

export function TaskCompletionForm({
  requiredProof,
  blockedReason,
  isSubmitting,
  disabled = false,
  errorMessage,
  onSubmit,
}: TaskCompletionFormProps) {
  const [proof, setProof] = useState<UploadImage | null>(null);
  const [isPicking, setIsPicking] = useState(false);

  useEffect(() => {
    if (!requiredProof) {
      setProof(null);
    }
  }, [requiredProof]);

  const canSubmit =
    !disabled &&
    !isSubmitting &&
    !isPicking &&
    !blockedReason &&
    (!requiredProof || proof !== null);

  return (
    <Card variant="elevated" style={styles.container}>
      <AppText variant="subtitle">Concluir tarefa</AppText>

      {blockedReason ? (
        <View style={styles.notice}>
          <Ionicons
            name={APP_ICONS.info}
            size={IconSize.md}
            color={Colors.primary}
          />
          <AppText variant="body" color="textSecondary" style={styles.noticeText}>
            {blockedReason}
          </AppText>
        </View>
      ) : (
        <>
          <AppText variant="body" color="textSecondary">
            {requiredProof
              ? 'Envie uma foto para mostrar que você concluiu esta tarefa.'
              : 'Ao tocar no botão abaixo, sua tarefa será enviada para aprovação.'}
          </AppText>

          {requiredProof ? (
            <ImageUploadField
              label="Foto de comprovação *"
              image={proof}
              removeExistingImage={false}
              disabled={disabled || isSubmitting}
              onChange={setProof}
              onRemoveExistingImage={() => {}}
              onPickingChange={setIsPicking}
            />
          ) : null}
        </>
      )}

      {errorMessage ? (
        <View style={styles.errorBox}>
          <AppText variant="caption" color="danger">
            {errorMessage}
          </AppText>
        </View>
      ) : null}

      <Button
        title={isSubmitting ? 'Enviando...' : 'Concluí!'}
        variant="primary"
        size="lg"
        icon={APP_ICONS.success}
        disabled={!canSubmit}
        loading={isSubmitting}
        haptic
        onPress={() => {
          if (canSubmit) {
            onSubmit(requiredProof ? (proof ?? undefined) : undefined);
          }
        }}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.md,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    backgroundColor: Colors.primarySoft,
  },
  noticeText: {
    flex: 1,
  },
  errorBox: {
    backgroundColor: Colors.dangerSoft,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    padding: Spacing.sm,
  },
});
