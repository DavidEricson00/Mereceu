import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import ScreenScrollView from '@/components/Screen';
import { AppText, Card } from '@/components/ui';
import {
  APP_ICONS,
  Colors,
  IconSize,
  Radius,
  Spacing,
} from '@/constants/theme';

export default function SelectRoleScreen() {
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
      >
        <View style={styles.header}>
          <AppText variant="display" style={styles.title}>
            Quem vai usar?
          </AppText>
          <AppText variant="body" color="textSecondary" style={styles.subtitle}>
            Escolha seu perfil para entrar no app.
          </AppText>
        </View>

        <View style={styles.cards}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Entrar como responsável"
            onPress={() => router.push('/auth/responsible-login')}
            style={({ pressed }) => [pressed && styles.pressed]}
          >
            <Card variant="elevated" style={styles.roleCard}>
              <View style={[styles.avatarCircle, styles.responsibleCircle]}>
                <Image
                  source={require('@/assets/images/pai.png')}
                  style={styles.avatarImage}
                  resizeMode="cover"
                />
              </View>

              <AppText variant="title" style={styles.cardTitle}>
                Sou responsável
              </AppText>
              <AppText
                variant="body"
                color="textSecondary"
                style={styles.cardText}
              >
                Crio tarefas, aprovo conclusões e gerencio as recompensas da
                família.
              </AppText>

              <View style={styles.actionRow}>
                <AppText variant="bodyBold" color="primary">
                  Entrar como responsável
                </AppText>
                <Ionicons
                  name={APP_ICONS.chevronRight}
                  size={IconSize.sm}
                  color={Colors.primary}
                />
              </View>
            </Card>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Entrar como filho"
            onPress={() => router.push('/auth/child-login')}
            style={({ pressed }) => [pressed && styles.pressed]}
          >
            <Card variant="gold" style={styles.roleCard}>
              <View style={[styles.avatarCircle, styles.childCircle]}>
                <Image
                  source={require('@/assets/images/filho.png')}
                  style={styles.avatarImage}
                  resizeMode="cover"
                />
              </View>

              <AppText variant="title" style={styles.cardTitle}>
                Sou filho
              </AppText>
              <AppText
                variant="body"
                color="textSecondary"
                style={styles.cardText}
              >
                Cumpro minhas missões, ganho pontos e troco por prêmios na loja.
              </AppText>

              <View style={[styles.actionRow, styles.childActionRow]}>
                <AppText variant="bodyBold" color="goldDeep">
                  Entrar como filho
                </AppText>
                <Ionicons
                  name={APP_ICONS.chevronRight}
                  size={IconSize.sm}
                  color={Colors.goldDeep}
                />
              </View>
            </Card>
          </Pressable>
        </View>
      </ScreenScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    gap: Spacing.xl,
  },
  header: {
    alignItems: 'center',
    gap: Spacing.xs,
  },
  title: {
    textAlign: 'center',
  },
  subtitle: {
    textAlign: 'center',
  },
  cards: {
    gap: Spacing.md,
  },
  pressed: {
    opacity: 0.85,
  },
  roleCard: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm,
  },
  avatarCircle: {
    width: 92,
    height: 92,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xxs,
  },
  responsibleCircle: {
    backgroundColor: Colors.primarySoft,
  },
  childCircle: {
    backgroundColor: Colors.surface,
    borderWidth: 2,
    borderColor: Colors.goldBorder,
  },
  avatarImage: {
    width: 84,
    height: 84,
    borderRadius: Radius.full,
  },
  cardTitle: {
    textAlign: 'center',
  },
  cardText: {
    textAlign: 'center',
    maxWidth: 290,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xxs,
    marginTop: Spacing.xs,
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.full,
  },
  childActionRow: {
    backgroundColor: Colors.surface,
  },
});
