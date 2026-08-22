import { ScrollView, type ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface ScreenScrollViewProps extends ScrollViewProps {
  children: React.ReactNode;
}

export default function ScreenScrollView({
  children,
  contentContainerStyle,
  ...props
}: ScreenScrollViewProps) {
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      {...props}
      contentContainerStyle={[
        {
          paddingBottom: insets.bottom + 24,
        },
        contentContainerStyle,
      ]}
    >
      {children}
    </ScrollView>
  );
}

