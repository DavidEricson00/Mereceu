
import { isAxiosError } from 'axios';
import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  TouchableOpacity,
  View,
} from 'react-native';

import { Colors } from '@/constants/colors';

export function ProfileSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

export function ProfileDetail({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <View style={styles.detail}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

export function ProfileInput({
  label,
  style,
  ...props
}: TextInputProps & { label: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...props}
        accessibilityLabel={label}
        placeholderTextColor={Colors.textGray}
        style={[styles.input, style]}
      />
    </View>
  );
}

type ButtonVariant = 'primary' | 'outline' | 'danger';

export function ProfileButton({
  title,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
}: {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
}) {
  const isDisabled = disabled || loading;
  const textColor =
    variant === 'primary'
      ? '#FFFFFF'
      : variant === 'danger'
        ? '#B42318'
        : Colors.primary;

  return (
    <TouchableOpacity
      accessibilityRole="button"
      disabled={isDisabled}
      onPress={onPress}
      style={[
        styles.button,
        variant === 'primary' && styles.primaryButton,
        variant === 'outline' && styles.outlineButton,
        variant === 'danger' && styles.dangerButton,
        isDisabled && styles.disabledButton,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <Text style={[styles.buttonText, { color: textColor }]}>
          {title}
        </Text>
      )}
    </TouchableOpacity>
  );
}

export function getProfileErrorMessage(
  error: unknown,
  fallback: string,
): string {
    if (isAxiosError(error)) {
    const response = error.response?.data as
      | { message?: unknown }
      | undefined;

    if (typeof response?.message === 'string') {
      return response.message;
    }
  }

  return error instanceof Error ? error.message : fallback;
}

export const profileStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  container: {
    flexGrow: 1,
    padding: 28,
    gap: 18,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: Colors.textDark,
    marginTop: 20,
  },
  subtitle: {
    fontSize: 15,
    color: Colors.textGray,
  },
  warning: {
    fontSize: 13,
    color: Colors.textGray,
    lineHeight: 19,
  },
});

const styles = StyleSheet.create({
  section: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
    gap: 14,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textDark,
  },
  detail: {
    gap: 4,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textGray,
  },
  detailValue: {
    fontSize: 16,
    color: Colors.textDark,
  },
  field: {
    gap: 7,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: Colors.textDark,
    fontSize: 15,
  },
  button: {
    minHeight: 48,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  primaryButton: {
    backgroundColor: Colors.primary,
  },
  outlineButton: {
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  dangerButton: {
    borderWidth: 1,
    borderColor: '#B42318',
  },
  disabledButton: {
    opacity: 0.5,
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
});
