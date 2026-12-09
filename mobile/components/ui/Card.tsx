import {
  StyleSheet,
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from 'react-native';

import { Colors, Radius, Shadows, Spacing } from '@/constants/theme';

export type CardVariant = 'default' | 'elevated' | 'gold' | 'subtle';

export interface CardProps extends ViewProps {
  variant?: CardVariant;
  style?: StyleProp<ViewStyle>;
}

export function Card({
  variant = 'default',
  style,
  children,
  ...props
}: CardProps) {
  return (
    <View style={[styles.base, VARIANT_STYLES[variant], style]} {...props}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radius.xl,
    borderCurve: 'continuous',
    padding: Spacing.md,
  },
});

const VARIANT_STYLES: Record<CardVariant, ViewStyle> = {
  default: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    boxShadow: Shadows.card,
  },
  elevated: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    boxShadow: Shadows.raised,
  },
  gold: {
    backgroundColor: Colors.goldSoft,
    borderWidth: 1.5,
    borderColor: Colors.goldBorder,
    boxShadow: Shadows.gold,
  },
  subtle: {
    backgroundColor: Colors.primarySurface,
    borderWidth: 1,
    borderColor: Colors.primarySoft,
  },
};
