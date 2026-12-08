import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import {
  APP_ICONS,
  Colors,
  IconSize,
  Radius,
  Spacing,
  TouchTarget,
} from '@/constants/theme';

interface AuthHeaderProps {
  title?: string;
}

export default function AuthHeader({ title }: AuthHeaderProps) {
  return (
    <View style={styles.header}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Voltar"
        onPress={() => router.back()}
        style={({ pressed }) => [
          styles.backButton,
          pressed && styles.backButtonPressed,
        ]}
      >
        <Ionicons
          name={APP_ICONS.back}
          size={IconSize.md}
          color={Colors.textDark}
        />
      </Pressable>

      {title ? (
        <AppText variant="subtitle" color="primary" numberOfLines={1}>
          {title}
        </AppText>
      ) : (
        <Image
          source={require('@/assets/images/logo.png')}
          style={styles.logo}
          resizeMode="contain"
          accessibilityLabel="Mereceu"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  backButton: {
    position: 'absolute',
    left: Spacing.lg,
    minWidth: TouchTarget.min,
    minHeight: TouchTarget.min,
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonPressed: {
    backgroundColor: Colors.primarySoft,
  },
  logo: {
    width: 148,
    height: 44,
  },
});
