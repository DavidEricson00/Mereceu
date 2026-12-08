import { ScrollView, type ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Spacing } from '@/constants/theme';

export default function ScreenScrollView({
  contentContainerStyle,
  keyboardShouldPersistTaps = 'handled',
  ...props
}: ScrollViewProps) {
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      keyboardShouldPersistTaps={keyboardShouldPersistTaps}
      contentContainerStyle={[
        contentContainerStyle,
        { paddingBottom: Math.max(insets.bottom, Spacing.md) + Spacing.xl },
      ]}
      {...props}
    />
  );
}
