import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import {
  Colors,
  IconSize,
  Radius,
  Spacing,
  type AppIconName,
} from '@/constants/theme';

export interface EmptyStateProps {
  icon: AppIconName;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  tone?: 'primary' | 'gold';
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  tone = 'primary',
}: EmptyStateProps) {
  const isGold = tone === 'gold';

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.iconCircle,
          {
            backgroundColor: isGold ? Colors.goldSoft : Colors.primarySoft,
          },
        ]}
      >
        <Ionicons
          name={icon}
          size={IconSize.xl}
          color={isGold ? Colors.goldDark : Colors.primary}
        />
      </View>

      <AppText variant="subtitle" style={styles.title}>
        {title}
      </AppText>

      {description ? (
        <AppText variant="body" color="textGray" style={styles.description}>
          {description}
        </AppText>
      ) : null}

      {actionLabel && onAction ? (
        <Button
          title={actionLabel}
          onPress={onAction}
          variant={isGold ? 'gold' : 'primary'}
          style={styles.button}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xxl,
    paddingHorizontal: Spacing.xl,
    gap: Spacing.sm,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xxs,
  },
  title: {
    textAlign: 'center',
  },
  description: {
    textAlign: 'center',
    maxWidth: 300,
  },
  button: {
    marginTop: Spacing.xs,
  },
});
