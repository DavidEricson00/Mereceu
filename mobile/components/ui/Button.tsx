import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { AppText } from '@/components/ui/AppText';
import {
  Colors,
  IconSize,
  Motion,
  Radius,
  Spacing,
  TouchTarget,
  type AppIconName,
} from '@/constants/theme';

export type ButtonVariant = 'primary' | 'secondary' | 'gold' | 'danger' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps {
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: AppIconName;
  iconPosition?: 'left' | 'right';
  loading?: boolean;
  disabled?: boolean;
  haptic?: boolean;
  fullWidth?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

const VARIANT_STYLES: Record<
  ButtonVariant,
  { backgroundColor: string; borderColor?: string; textColor: string }
> = {
  primary: {
    backgroundColor: Colors.primary,
    textColor: Colors.onPrimary,
  },
  secondary: {
    backgroundColor: Colors.surface,
    borderColor: Colors.primary,
    textColor: Colors.primary,
  },
  gold: {
    backgroundColor: Colors.gold,
    textColor: Colors.onGold,
  },
  danger: {
    backgroundColor: Colors.danger,
    textColor: Colors.onPrimary,
  },
  ghost: {
    backgroundColor: 'transparent',
    textColor: Colors.primary,
  },
};

const SIZE_STYLES: Record<
  ButtonSize,
  { minHeight: number; paddingHorizontal: number; paddingVertical: number }
> = {
  sm: {
    minHeight: TouchTarget.min,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  md: {
    minHeight: 50,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  lg: {
    minHeight: TouchTarget.childPrimary,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
  },
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  iconPosition = 'left',
  loading = false,
  disabled = false,
  haptic = false,
  fullWidth = false,
  accessibilityLabel,
  style,
}: ButtonProps) {
  const reducedMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const isDisabled = disabled || loading;
  const palette = VARIANT_STYLES[variant];
  const dimensions = SIZE_STYLES[size];

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));

  function handlePressIn() {
    if (isDisabled || reducedMotion) {
      return;
    }

    scale.set(
      withTiming(0.97, { duration: Motion.press, easing: EASE_OUT }),
    );
  }

  function handlePressOut() {
    if (reducedMotion) {
      return;
    }

    scale.set(withTiming(1, { duration: Motion.press, easing: EASE_OUT }));
  }

  function handlePress() {
    if (isDisabled) {
      return;
    }

    if (haptic) {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    onPress?.();
  }

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={handlePress}
      style={[
        styles.base,
        {
          backgroundColor: palette.backgroundColor,
          borderColor: palette.borderColor ?? 'transparent',
          borderWidth: palette.borderColor ? 1.5 : 0,
          minHeight: dimensions.minHeight,
          paddingHorizontal: dimensions.paddingHorizontal,
          paddingVertical: dimensions.paddingVertical,
          opacity: isDisabled ? 0.55 : 1,
        },
        fullWidth && styles.fullWidth,
        animatedStyle,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={palette.textColor} />
      ) : (
        <View style={styles.content}>
          {icon && iconPosition === 'left' ? (
            <Ionicons
              name={icon}
              size={IconSize.sm}
              color={palette.textColor}
            />
          ) : null}

          <AppText
            variant="button"
            style={{ color: palette.textColor }}
            numberOfLines={1}
          >
            {title}
          </AppText>

          {icon && iconPosition === 'right' ? (
            <Ionicons
              name={icon}
              size={IconSize.sm}
              color={palette.textColor}
            />
          ) : null}
        </View>
      )}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radius.full,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullWidth: {
    width: '100%',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
  },
});
