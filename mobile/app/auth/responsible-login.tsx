import { router } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getFriendlyApiErrorMessage } from '@/api/error-messages';
import AuthHeader from '@/components/AuthHeader';
import { AppText, Button, Card, Input, useToast } from '@/components/ui';
import { APP_ICONS, Colors, Spacing, TouchTarget } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';

export default function ResponsibleLoginScreen() {
  const { signInResponsible } = useAuth();
  const toast = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleEmailLogin() {
    if (!email.trim() || !password.trim()) {
      toast.warning('Preencha e-mail e senha para entrar.');
      return;
    }

    try {
      setLoading(true);
      await signInResponsible({ email: email.trim(), password });
      router.replace('/(protected)/(responsible)/(main)/home');
    } catch (error) {
      toast.error(getFriendlyApiErrorMessage(error, 'Não foi possível entrar.'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <AuthHeader />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.heading}>
            <AppText variant="title" style={styles.center}>
              Entrar como responsável
            </AppText>
            <AppText variant="body" color="textSecondary" style={styles.center}>
              Use seu e-mail e senha cadastrados.
            </AppText>
          </View>

          <Card style={styles.formCard}>
            <Input
              label="E-mail"
              icon={APP_ICONS.mail}
              placeholder="nome@exemplo.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              value={email}
              onChangeText={setEmail}
              editable={!loading}
            />

            <Input
              label="Senha"
              icon={APP_ICONS.lock}
              placeholder="Digite sua senha"
              isPassword
              value={password}
              onChangeText={setPassword}
              editable={!loading}
            />

            <Button
              title="Entrar"
              size="lg"
              fullWidth
              loading={loading}
              haptic
              onPress={() => void handleEmailLogin()}
              style={styles.submitButton}
            />
          </Card>

          <View style={styles.footerRow}>
            <AppText variant="body" color="textSecondary">
              Ainda não tem conta?
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Ir para cadastro"
              style={styles.linkButton}
              onPress={() => router.push('/auth/responsible-register')}
            >
              <AppText variant="bodyBold" color="primary">
                Cadastre-se
              </AppText>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  flex: {
    flex: 1,
  },
  container: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xxl,
    gap: Spacing.lg,
  },
  heading: {
    gap: Spacing.xxs,
    alignItems: 'center',
  },
  center: {
    textAlign: 'center',
  },
  formCard: {
    gap: Spacing.md,
    padding: Spacing.lg,
  },
  submitButton: {
    marginTop: Spacing.xs,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
  },
  linkButton: {
    minHeight: TouchTarget.min,
    justifyContent: 'center',
    paddingHorizontal: Spacing.xxs,
  },
});
