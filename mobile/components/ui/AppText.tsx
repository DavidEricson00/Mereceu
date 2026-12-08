import { Text, type TextProps } from 'react-native';

import {
  Colors,
  Typography,
  type ColorToken,
  type TypographyVariant,
} from '@/constants/theme';

export interface AppTextProps extends TextProps {
  variant?: TypographyVariant;
  color?: ColorToken;
}

export function AppText({
  variant = 'body',
  color,
  style,
  ...props
}: AppTextProps) {
  return (
    <Text
      style={[
        Typography[variant],
        color ? { color: Colors[color] } : undefined,
        style,
      ]}
      {...props}
    />
  );
}
