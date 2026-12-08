import { router } from 'expo-router';
import { Image, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, Button } from '@/components/ui';
import { APP_ICONS, Colors, Spacing } from '@/constants/theme';

export default function WelcomeScreen() {
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.hero}>
          <Image
            source={require('@/assets/images/logo-principal.png')}
            style={styles.logoPrincipal}
            resizeMode="contain"
            accessibilityLabel="Logo Mereceu"
          />
          <Image
            source={require('@/assets/images/logo.png')}
            style={styles.logoTexto}
            resizeMode="contain"
            accessibilityLabel="Mereceu"
          />
          <AppText variant="body" color="textSecondary" style={styles.subtitle}>
            Transformando tarefas do dia a dia em conquistas em família.
          </AppText>
        </View>

        <Button
          title="Começar"
          size="lg"
          icon={APP_ICONS.chevronRight}
          iconPosition="right"
          fullWidth
          haptic
          onPress={() => router.push('/auth/select-role')}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  container: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.xxl,
  },
  hero: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  logoPrincipal: {
    width: 156,
    height: 156,
  },
  logoTexto: {
    width: 148,
    height: 52,
  },
  subtitle: {
    textAlign: 'center',
    maxWidth: 300,
    marginTop: Spacing.xs,
  },
});
