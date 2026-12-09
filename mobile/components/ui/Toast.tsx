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
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import {
  APP_ICONS,
  Colors,
  IconSize,
  Motion,
  Radius,
  Shadows,
  Spacing,
  type AppIconName,
} from '@/constants/theme';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastOptions {
  variant?: ToastVariant;
  title?: string;
  message: string;
  durationMs?: number;
}

interface ToastState extends Required<Pick<ToastOptions, 'variant' | 'message'>> {
  id: number;
  title?: string;
  durationMs: number;
}

interface ToastContextValue {
  showToast: (options: ToastOptions) => void;
  success: (message: string, title?: string) => void;
  error: (message: string, title?: string) => void;
  warning: (message: string, title?: string) => void;
  info: (message: string, title?: string) => void;
  dismissToast: () => void;
}

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

const VARIANT_CONFIG: Record<
  ToastVariant,
  { icon: AppIconName; bg: string; border: string; accent: string }
> = {
  success: {
    icon: APP_ICONS.success,
    bg: Colors.successSoft,
    border: Colors.successBorder,
    accent: Colors.success,
  },
  error: {
    icon: APP_ICONS.error,
    bg: Colors.dangerSoft,
    border: Colors.dangerBorder,
    accent: Colors.danger,
  },
  warning: {
    icon: APP_ICONS.warning,
    bg: Colors.warningSoft,
    border: Colors.warningBorder,
    accent: Colors.warning,
  },
  info: {
    icon: APP_ICONS.info,
    bg: Colors.infoSoft,
    border: Colors.infoBorder,
    accent: Colors.info,
  },
};

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const [toast, setToast] = useState<ToastState | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const idRef = useRef(0);

  const opacity = useSharedValue(0);
  const translateY = useSharedValue(-16);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const dismissToast = useCallback(() => {
    clearTimer();

    if (reducedMotion) {
      opacity.set(0);
      translateY.set(0);
      setToast(null);
      return;
    }

    opacity.set(withTiming(0, { duration: Motion.fast, easing: EASE_OUT }));
    translateY.set(
      withTiming(-12, { duration: Motion.fast, easing: EASE_OUT }),
    );
    timerRef.current = setTimeout(() => {
      setToast(null);
    }, Motion.fast);
  }, [clearTimer, opacity, reducedMotion, translateY]);

  const showToast = useCallback(
    ({
      variant = 'info',
      title,
      message,
      durationMs = 3400,
    }: ToastOptions) => {
      clearTimer();
      idRef.current += 1;

      if (variant === 'success') {
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        );
      } else if (variant === 'error') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }

      setToast({ id: idRef.current, variant, title, message, durationMs });

      if (reducedMotion) {
        opacity.set(1);
        translateY.set(0);
      } else {
        opacity.set(0);
        translateY.set(-16);
        opacity.set(
          withTiming(1, { duration: Motion.base, easing: EASE_OUT }),
        );
        translateY.set(
          withTiming(0, { duration: Motion.base, easing: EASE_OUT }),
        );
      }

      timerRef.current = setTimeout(() => {
        dismissToast();
      }, durationMs);
    },
    [clearTimer, dismissToast, opacity, reducedMotion, translateY],
  );

  useEffect(() => clearTimer, [clearTimer]);

  const success = useCallback(
    (message: string, title?: string) =>
      showToast({ variant: 'success', message, title }),
    [showToast],
  );

  const error = useCallback(
    (message: string, title?: string) =>
      showToast({ variant: 'error', message, title }),
    [showToast],
  );

  const warning = useCallback(
    (message: string, title?: string) =>
      showToast({ variant: 'warning', message, title }),
    [showToast],
  );

  const info = useCallback(
    (message: string, title?: string) =>
      showToast({ variant: 'info', message, title }),
    [showToast],
  );

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ translateY: translateY.get() }],
  }));

  const config = toast ? VARIANT_CONFIG[toast.variant] : null;

  return (
    <ToastContext.Provider
      value={{ showToast, success, error, warning, info, dismissToast }}
    >
      {children}

      {toast && config ? (
        <View
          pointerEvents="box-none"
          style={[styles.wrapper, { top: Math.max(insets.top, Spacing.sm) + Spacing.xs }]}
        >
          <Animated.View style={[styles.animated, animatedStyle]}>
            <Pressable
              accessibilityRole="alert"
              onPress={dismissToast}
              style={[
                styles.card,
                {
                  backgroundColor: config.bg,
                  borderColor: config.border,
                },
              ]}
            >
              <Ionicons
                name={config.icon}
                size={IconSize.md}
                color={config.accent}
              />

              <View style={styles.textBox}>
                {toast.title ? (
                  <AppText
                    variant="label"
                    style={{ color: config.accent }}
                    numberOfLines={1}
                  >
                    {toast.title}
                  </AppText>
                ) : null}
                <AppText
                  variant="bodySemiBold"
                  style={{ color: Colors.textDark }}
                >
                  {toast.message}
                </AppText>
              </View>

              <Ionicons
                name={APP_ICONS.close}
                size={IconSize.sm}
                color={Colors.textGray}
              />
            </Pressable>
          </Animated.View>
        </View>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);

  if (!ctx) {
    throw new Error('useToast deve ser usado dentro de um ToastProvider.');
  }

  return ctx;
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: Spacing.md,
    right: Spacing.md,
    zIndex: 1000,
    alignItems: 'center',
  },
  animated: {
    width: '100%',
    maxWidth: 440,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.xl,
    borderCurve: 'continuous',
    borderWidth: 1.5,
    boxShadow: Shadows.overlay,
  },
  textBox: {
    flex: 1,
    gap: 2,
  },
});
