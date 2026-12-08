import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';

import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  ImageUploadField,
} from '@/components/ImageUploadField';

import { Colors } from '@/constants/colors';

import type {
  UploadImage,
} from '@/types/upload';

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
  const [proof, setProof] =
    useState<UploadImage | null>(null);

  const [isPicking, setIsPicking] =
    useState(false);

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
    <View style={styles.container}>
      <Text style={styles.title}>
        Concluir tarefa
      </Text>

      {blockedReason ? (
        <View style={styles.notice}>
          <Ionicons
            name="information-circle-outline"
            size={22}
            color={Colors.textGray}
          />

          <Text style={styles.noticeText}>
            {blockedReason}
          </Text>
        </View>
      ) : (
        <>
          <Text style={styles.description}>
            {requiredProof
              ? 'Envie uma foto para comprovar que você concluiu esta tarefa.'
              : 'Ao concluir, sua tarefa será enviada para aprovação de um responsável.'}
          </Text>

          {requiredProof && (
            <ImageUploadField
                label="Foto de comprovação *"
                image={proof}
                removeExistingImage={false}
                disabled={disabled || isSubmitting}
                onChange={setProof}
                onRemoveExistingImage={() => {}}
                onPickingChange={setIsPicking}
            />
            )}
        </>
      )}

      {errorMessage && (
        <Text
          accessibilityRole="alert"
          style={styles.error}
        >
          {errorMessage}
        </Text>
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityState={{
          disabled: !canSubmit,
          busy: isSubmitting,
        }}
        disabled={!canSubmit}
        onPress={() => {
          if (canSubmit) {
            onSubmit(
              requiredProof
                ? proof ?? undefined
                : undefined,
            );
          }
        }}
        style={[
          styles.button,
          !canSubmit && styles.disabled,
        ]}
      >
        {isSubmitting ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Ionicons
            name="checkmark-circle-outline"
            size={22}
            color="#FFFFFF"
          />
        )}

        <Text style={styles.buttonText}>
          {isSubmitting
            ? 'Enviando...'
            : 'Concluí'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },

  title: {
    color: Colors.textDark,
    fontSize: 19,
    fontWeight: '700',
  },

  description: {
    color: Colors.textGray,
    fontSize: 14,
    lineHeight: 21,
  },

  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 10,
    backgroundColor: Colors.background,
  },

  noticeText: {
    flex: 1,
    color: Colors.textGray,
    fontSize: 14,
    lineHeight: 20,
  },

  error: {
    color: '#B42318',
    fontSize: 14,
    lineHeight: 20,
  },

  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    borderRadius: 12,
    minHeight: 50,
    gap: 8,
    padding: 14,
  },

  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },

  disabled: {
    opacity: 0.45,
  },
});