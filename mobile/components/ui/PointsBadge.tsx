import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import {
  APP_ICONS,
  Colors,
  IconSize,
  Radius,
  Spacing,
} from '@/constants/theme';

export type PointsBadgeSize = 'sm' | 'md' | 'lg';

export interface PointsBadgeProps {
  points: number;
  size?: PointsBadgeSize;
  prefix?: string;
  showSuffix?: boolean;
  style?: StyleProp<ViewStyle>;
}

const SIZE_CONFIG: Record<
  PointsBadgeSize,
  {
    iconSize: number;
    textVariant: 'pointsSmall' | 'pointsMedium' | 'pointsLarge';
    paddingH: number;
    paddingV: number;
  }
> = {
  sm: {
    iconSize: IconSize.xs,
    textVariant: 'pointsSmall',
    paddingH: Spacing.sm,
    paddingV: Spacing.xxs,
  },
  md: {
    iconSize: IconSize.sm,
    textVariant: 'pointsMedium',
    paddingH: Spacing.md,
    paddingV: Spacing.xs,
  },
  lg: {
    iconSize: IconSize.lg,
    textVariant: 'pointsLarge',
    paddingH: Spacing.lg,
    paddingV: Spacing.sm,
  },
};

export function PointsBadge({
  points,
  size = 'sm',
  prefix = '',
  showSuffix = true,
  style,
}: PointsBadgeProps) {
  const cfg = SIZE_CONFIG[size];
  const suffix = showSuffix ? (points === 1 ? ' pt' : ' pts') : '';

  return (
    <View
      accessibilityLabel={`${prefix}${points} ${points === 1 ? 'ponto' : 'pontos'}`}
      style={[
        styles.container,
        {
          paddingHorizontal: cfg.paddingH,
          paddingVertical: cfg.paddingV,
        },
        style,
      ]}
    >
      <Ionicons
        name={APP_ICONS.points}
        size={cfg.iconSize}
        color={Colors.gold}
      />
      <AppText variant={cfg.textVariant} selectable>
        {`${prefix}${points}${suffix}`}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: Spacing.xxs,
    backgroundColor: Colors.goldSoft,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
    borderRadius: Radius.full,
  },
});
