import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import {
  Colors,
  IconSize,
  Radius,
  Spacing,
  type AppIconName,
} from '@/constants/theme';

export type BadgeTone =
  | 'neutral'
  | 'primary'
  | 'gold'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info';

export interface BadgeProps {
  label: string;
  tone?: BadgeTone;
  icon?: AppIconName;
  style?: StyleProp<ViewStyle>;
}

const TONE_MAP: Record<
  BadgeTone,
  { backgroundColor: string; borderColor: string; color: string }
> = {
  neutral: {
    backgroundColor: Colors.surfaceMuted,
    borderColor: Colors.border,
    color: Colors.textSecondary,
  },
  primary: {
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.primarySurface,
    color: Colors.primary,
  },
  gold: {
    backgroundColor: Colors.goldSoft,
    borderColor: Colors.goldBorder,
    color: Colors.goldDeep,
  },
  success: {
    backgroundColor: Colors.successSoft,
    borderColor: Colors.successBorder,
    color: Colors.success,
  },
  warning: {
    backgroundColor: Colors.warningSoft,
    borderColor: Colors.warningBorder,
    color: Colors.warning,
  },
  danger: {
    backgroundColor: Colors.dangerSoft,
    borderColor: Colors.dangerBorder,
    color: Colors.danger,
  },
  info: {
    backgroundColor: Colors.infoSoft,
    borderColor: Colors.infoBorder,
    color: Colors.info,
  },
};

export function Badge({ label, tone = 'neutral', icon, style }: BadgeProps) {
  const palette = TONE_MAP[tone];

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: palette.backgroundColor,
          borderColor: palette.borderColor,
        },
        style,
      ]}
    >
      {icon ? (
        <Ionicons name={icon} size={IconSize.xs} color={palette.color} />
      ) : null}
      <AppText
        variant="caption"
        style={[styles.label, { color: palette.color }]}
        numberOfLines={1}
      >
        {label}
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
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xxs,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  label: {
    fontWeight: '700',
  },
});
