import { useEffect } from 'react';
import {
  StyleSheet,
  View,
  type DimensionValue,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { Colors, Radius, Spacing } from '@/constants/theme';

export interface SkeletonBoxProps {
  width?: DimensionValue;
  height: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

export function SkeletonBox({
  width = '100%',
  height,
  borderRadius = Radius.md,
  style,
}: SkeletonBoxProps) {
  const reducedMotion = useReducedMotion();
  const opacity = useSharedValue(0.55);

  useEffect(() => {
    if (reducedMotion) {
      opacity.set(0.65);
      return;
    }

    opacity.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: 750, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.45, {
            duration: 750,
            easing: Easing.inOut(Easing.ease),
          }),
        ),
        -1,
        false,
      ),
    );
  }, [opacity, reducedMotion]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
  }));

  return (
    <Animated.View
      style={[
        styles.box,
        { width, height, borderRadius },
        animatedStyle,
        style,
      ]}
    />
  );
}

export interface LoadingStateProps {
  count?: number;
  cardHeight?: number;
  style?: StyleProp<ViewStyle>;
}

export function LoadingState({
  count = 3,
  cardHeight = 96,
  style,
}: LoadingStateProps) {
  return (
    <View
      accessibilityLabel="Carregando conteúdo"
      accessibilityState={{ busy: true }}
      style={[styles.list, style]}
    >
      {Array.from({ length: count }).map((_, index) => (
        <View key={index} style={styles.card}>
          <SkeletonBox width="45%" height={18} />
          <SkeletonBox width="85%" height={14} />
          <SkeletonBox
            width="30%"
            height={Math.max(20, cardHeight - 68)}
            borderRadius={Radius.full}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: Colors.borderSubtle,
    borderCurve: 'continuous',
  },
  list: {
    gap: Spacing.sm,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
});
