import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { getFriendlyApiErrorMessage } from '@/api/error-messages';
import { AppText, Button, Card, Input, type InputProps } from '@/components/ui';
import { Colors, Spacing } from '@/constants/theme';

export function getProfileErrorMessage(
  error: unknown,
  fallback: string,
): string {
  return getFriendlyApiErrorMessage(error, fallback);
}

export function ProfileSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <Card style={profileStyles.section}>
      <AppText variant="subtitle">{title}</AppText>
      {children}
    </Card>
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
    <View style={profileStyles.detailRow}>
      <AppText variant="caption" color="textGray">
        {label}
      </AppText>
      <AppText variant="bodySemiBold" selectable>
        {value}
      </AppText>
    </View>
  );
}

export function ProfileInput({
  label,
  ...props
}: InputProps & { label: string }) {
  return <Input label={label} {...props} />;
}

export function ProfileButton({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'outline' | 'danger';
  loading?: boolean;
  disabled?: boolean;
}) {
  return (
    <Button
      title={title}
      onPress={onPress}
      variant={variant === 'outline' ? 'secondary' : variant}
      loading={loading}
      disabled={disabled}
      fullWidth
    />
  );
}

export const profileStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    gap: Spacing.md,
  },
  section: {
    gap: Spacing.sm,
    padding: Spacing.lg,
  },
  detailRow: {
    gap: 2,
    paddingVertical: Spacing.xxs,
  },
  warning: {
    color: Colors.textSecondary,
  },
});
