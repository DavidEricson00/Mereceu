import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { AppText } from '@/components/ui/AppText';
import {
  APP_ICONS,
  Colors,
  IconSize,
  Motion,
  Radius,
  Shadows,
  Spacing,
} from '@/constants/theme';

export interface CelebrationPayload {
  title: string;
  subtitle?: string;
  points?: number;
}

interface CelebrationContextValue {
  celebrate: (payload: CelebrationPayload) => void;
}

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

const SPARKLE_OFFSETS = [
  { x: -72, y: -44, color: Colors.gold },
  { x: 74, y: -38, color: Colors.primaryLight },
  { x: -58, y: 42, color: Colors.goldLight },
  { x: 64, y: 36, color: Colors.gold },
  { x: 0, y: -68, color: Colors.primary },
];

const CelebrationContext = createContext<CelebrationContextValue | undefined>(
  undefined,
);

export function CelebrationProvider({ children }: { children: ReactNode }) {
  const reducedMotion = useReducedMotion();
  const [payload, setPayload] = useState<CelebrationPayload | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.92);
  const sparkleProgress = useSharedValue(0);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const celebrate = useCallback(
    (next: CelebrationPayload) => {
      clearTimer();
      setPayload(next);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      if (reducedMotion) {
        opacity.set(1);
        scale.set(1);
        sparkleProgress.set(1);
      } else {
        opacity.set(0);
        scale.set(0.92);
        sparkleProgress.set(0);

        opacity.set(
          withSequence(
            withTiming(1, { duration: Motion.base, easing: EASE_OUT }),
            withDelay(
              Motion.celebration - 500,
              withTiming(0, { duration: Motion.base, easing: EASE_OUT }),
            ),
          ),
        );
        scale.set(
          withTiming(1, { duration: Motion.slow, easing: EASE_OUT }),
        );
        sparkleProgress.set(
          withTiming(1, { duration: 700, easing: EASE_OUT }),
        );
      }

      timerRef.current = setTimeout(() => {
        setPayload(null);
      }, Motion.celebration);
    },
    [clearTimer, opacity, reducedMotion, scale, sparkleProgress],
  );

  useEffect(() => clearTimer, [clearTimer]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ scale: scale.get() }],
  }));

  const sparkleStyle = useAnimatedStyle(() => ({
    opacity: sparkleProgress.get(),
    transform: [{ scale: 0.7 + sparkleProgress.get() * 0.3 }],
  }));

  return (
    <CelebrationContext.Provider value={{ celebrate }}>
      {children}

      {payload ? (
        <View pointerEvents="none" style={styles.overlay}>
          <Animated.View style={[styles.card, containerStyle]}>
            {!reducedMotion ? (
              <Animated.View style={[styles.sparklesLayer, sparkleStyle]}>
                {SPARKLE_OFFSETS.map((item, idx) => (
                  <View
                    key={idx}
                    style={[
                      styles.sparkle,
                      {
                        transform: [
                          { translateX: item.x },
                          { translateY: item.y },
                        ],
                      },
                    ]}
                  >
                    <Ionicons
                      name={APP_ICONS.points}
                      size={IconSize.sm}
                      color={item.color}
                    />
                  </View>
                ))}
              </Animated.View>
            ) : null}

            <View style={styles.trophyCircle}>
              <Ionicons
                name={APP_ICONS.trophy}
                size={IconSize.xl}
                color={Colors.goldDark}
              />
            </View>

            <AppText variant="title" style={styles.title}>
              {payload.title}
            </AppText>

            {payload.points !== undefined ? (
              <View style={styles.pointsRow}>
                <Ionicons
                  name={APP_ICONS.points}
                  size={IconSize.md}
                  color={Colors.gold}
                />
                <AppText variant="pointsMedium">
                  {payload.points > 0
                    ? `+${payload.points} pts`
                    : `${payload.points} pts`}
                </AppText>
              </View>
            ) : null}

            {payload.subtitle ? (
              <AppText
                variant="body"
                color="textSecondary"
                style={styles.subtitle}
              >
                {payload.subtitle}
              </AppText>
            ) : null}
          </Animated.View>
        </View>
      ) : null}
    </CelebrationContext.Provider>
  );
}

export function useCelebration(): CelebrationContextValue {
  const ctx = useContext(CelebrationContext);

  if (!ctx) {
    throw new Error(
      'useCelebration deve ser usado dentro de um CelebrationProvider.',
    );
  }

  return ctx;
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
    padding: Spacing.xl,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xxl,
    borderCurve: 'continuous',
    borderWidth: 2,
    borderColor: Colors.goldBorder,
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.xxl,
    alignItems: 'center',
    gap: Spacing.xs,
    boxShadow: Shadows.overlay,
    minWidth: 240,
  },
  sparklesLayer: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sparkle: {
    position: 'absolute',
  },
  trophyCircle: {
    width: 68,
    height: 68,
    borderRadius: Radius.full,
    backgroundColor: Colors.goldSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xxs,
  },
  title: {
    textAlign: 'center',
  },
  pointsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xxs,
    backgroundColor: Colors.goldSoft,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xxs,
    borderRadius: Radius.full,
  },
  subtitle: {
    textAlign: 'center',
  },
});
