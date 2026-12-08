import { Ionicons } from '@expo/vector-icons';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { AppText, Button, Card, SkeletonBox } from '@/components/ui';
import {
  APP_ICONS,
  Colors,
  IconSize,
  Motion,
  Radius,
  Spacing,
} from '@/constants/theme';

interface ChildPointsCardProps {
  points: number | null;
  familyName?: string | null;
  isLoading: boolean;
  errorMessage?: string | null;
  onRetry?: () => void;
}

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

export default function ChildPointsCard({
  points,
  familyName,
  isLoading,
  errorMessage,
  onRetry,
}: ChildPointsCardProps) {
  const reducedMotion = useReducedMotion();
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (points === null || reducedMotion) {
      return;
    }

    pulse.set(
      withSequence(
        withTiming(1.06, { duration: Motion.fast, easing: EASE_OUT }),
        withTiming(1, { duration: Motion.base, easing: EASE_OUT }),
      ),
    );
  }, [points, pulse, reducedMotion]);

  const animatedPointsStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.get() }],
  }));

  if (isLoading) {
    return (
      <Card variant="gold" style={styles.card}>
        <SkeletonBox width="45%" height={16} />
        <SkeletonBox width="55%" height={36} borderRadius={Radius.full} />
      </Card>
    );
  }

  if (errorMessage) {
    return (
      <Card variant="default" style={styles.errorCard}>
        <View style={styles.errorRow}>
          <Ionicons
            name={APP_ICONS.warning}
            size={IconSize.md}
            color={Colors.danger}
          />
          <AppText variant="body" color="danger" style={styles.errorText}>
            {errorMessage}
          </AppText>
        </View>
        {onRetry ? (
          <Button
            title="Tentar novamente"
            icon={APP_ICONS.refresh}
            variant="secondary"
            size="sm"
            onPress={onRetry}
          />
        ) : null}
      </Card>
    );
  }

  const displayPoints = points ?? 0;

  return (
    <Card variant="gold" style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.labelGroup}>
          <AppText variant="label" color="goldDeep">
            Seu saldo disponível
          </AppText>
          {familyName ? (
            <View style={styles.familyPill}>
              <Ionicons
                name={APP_ICONS.family}
                size={IconSize.xs}
                color={Colors.goldDeep}
              />
              <AppText variant="caption" color="goldDeep" numberOfLines={1}>
                {familyName}
              </AppText>
            </View>
          ) : null}
        </View>

        <View style={styles.starCircle}>
          <Ionicons
            name={APP_ICONS.points}
            size={IconSize.lg}
            color={Colors.goldDark}
          />
        </View>
      </View>

      <Animated.View style={[styles.pointsRow, animatedPointsStyle]}>
        <AppText variant="pointsLarge" selectable>
          {displayPoints}
        </AppText>
        <AppText variant="subtitle" color="goldDeep">
          {displayPoints === 1 ? 'ponto' : 'pontos'}
        </AppText>
      </Animated.View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  labelGroup: {
    flex: 1,
    gap: Spacing.xxs,
  },
  familyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: Spacing.xxs,
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
  },
  starCircle: {
    width: 48,
    height: 48,
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.goldBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointsRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.xs,
  },
  errorCard: {
    gap: Spacing.sm,
    borderColor: Colors.dangerBorder,
    backgroundColor: Colors.dangerSoft,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  errorText: {
    flex: 1,
  },
});
