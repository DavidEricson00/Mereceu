import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { AppText } from '@/components/ui/AppText';
import {
  APP_ICONS,
  Colors,
  IconSize,
  Radius,
  Spacing,
  TouchTarget,
  type AppIconName,
} from '@/constants/theme';

export interface ListItemProps {
  title: string;
  subtitle?: string | null;
  leftIcon?: AppIconName;
  left?: ReactNode;
  right?: ReactNode;
  showChevron?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function ListItem({
  title,
  subtitle,
  leftIcon,
  left,
  right,
  showChevron = false,
  onPress,
  style,
}: ListItemProps) {
  const content = (
    <View style={[styles.row, style]}>
      {left ? (
        <View style={styles.left}>{left}</View>
      ) : leftIcon ? (
        <View style={styles.iconCircle}>
          <Ionicons
            name={leftIcon}
            size={IconSize.sm}
            color={Colors.primary}
          />
        </View>
      ) : null}

      <View style={styles.body}>
        <AppText variant="bodyBold" numberOfLines={1}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" color="textGray" numberOfLines={2}>
            {subtitle}
          </AppText>
        ) : null}
      </View>

      {right ? <View style={styles.right}>{right}</View> : null}

      {showChevron ? (
        <Ionicons
          name={APP_ICONS.chevronRight}
          size={IconSize.sm}
          color={Colors.textMuted}
        />
      ) : null}
    </View>
  );

  if (!onPress) {
    return content;
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      style={({ pressed }) => [pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: TouchTarget.childPrimary,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    gap: Spacing.sm,
  },
  pressed: {
    opacity: 0.78,
  },
  left: {
    flexShrink: 0,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: Radius.full,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    gap: 2,
  },
  right: {
    flexShrink: 0,
  },
});
