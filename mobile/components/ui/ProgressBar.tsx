import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { Colors, Motion, Radius } from '@/constants/theme';

export interface ProgressBarProps {
  /** Valor entre 0 e 1 */
  progress: number;
  tone?: 'primary' | 'gold' | 'success';
  height?: number;
  style?: StyleProp<ViewStyle>;
}

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

const FILL_COLORS = {
  primary: Colors.primary,
  gold: Colors.gold,
  success: Colors.success,
} as const;

const TRACK_COLORS = {
  primary: Colors.primarySoft,
  gold: Colors.goldSoft,
  success: Colors.successSoft,
} as const;

export function ProgressBar({
  progress,
  tone = 'gold',
  height = 10,
  style,
}: ProgressBarProps) {
  const reducedMotion = useReducedMotion();
  const clamped = Math.max(0, Math.min(1, progress));
  const animatedProgress = useSharedValue(clamped);

  useEffect(() => {
    if (reducedMotion) {
      animatedProgress.set(clamped);
      return;
    }

    animatedProgress.set(
      withTiming(clamped, { duration: Motion.base, easing: EASE_OUT }),
    );
  }, [animatedProgress, clamped, reducedMotion]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${animatedProgress.get() * 100}%`,
  }));

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{
        min: 0,
        max: 100,
        now: Math.round(clamped * 100),
      }}
      style={[
        styles.track,
        { height, backgroundColor: TRACK_COLORS[tone] },
        style,
      ]}
    >
      <Animated.View
        style={[
          styles.fill,
          { height, backgroundColor: FILL_COLORS[tone] },
          fillStyle,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  fill: {
    position: 'absolute',
    left: 0,
    top: 0,
    borderRadius: Radius.full,
  },
});
