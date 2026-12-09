import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useLayoutEffect, useRef } from 'react';
import { BackHandler, Pressable } from 'react-native';

import { Colors } from '@/constants/colors';

interface UseScreenBackOptions {
  enabled: boolean;
  onBack: () => void;
  accessibilityLabel?: string;
}

export function useScreenBack({
  enabled,
  onBack,
  accessibilityLabel = 'Voltar',
}: UseScreenBackOptions) {
  const navigation = useNavigation();
  const onBackRef = useRef(onBack);

  useLayoutEffect(() => {
    onBackRef.current = onBack;
  }, [onBack]);

  useLayoutEffect(() => {
    if (!enabled) {
      return;
    }

    function handleBack() {
      onBackRef.current();
    }

    navigation.setOptions({
      headerLeft: () => (
        <Pressable
          onPress={handleBack}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          style={{
            marginLeft: 16,
            marginRight: 12,
          }}
        >
          <Ionicons
            name="arrow-back"
            size={24}
            color={Colors.textDark}
          />
        </Pressable>
      ),
    });

    const subscription =
      BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          handleBack();
          return true;
        },
      );

    return () => {
      subscription.remove();

      navigation.setOptions({
        headerLeft: undefined,
      });
    };
  }, [navigation, enabled, accessibilityLabel]);
}