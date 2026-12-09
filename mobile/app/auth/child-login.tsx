import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getFriendlyApiErrorMessage } from '@/api/error-messages';
import AuthHeader from '@/components/AuthHeader';
import { AppText, Button, Card, Input, useToast } from '@/components/ui';
import {
  APP_ICONS,
  Colors,
  IconSize,
  Radius,
  Spacing,
} from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';

export default function ChildLoginScreen() {
  const { signInChild } = useAuth();
  const toast = useToast();

  const [username, setUsername] = useState('');
  const [loginCode, setLoginCode] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleChildLogin() {
    if (!username.trim()) {
      toast.warning('Informe seu nome de usuário.');
      return;
    }

    if (!loginCode.trim()) {
      toast.warning('Informe o código de acesso fornecido pelo responsável.');
      return;
    }

    try {
      setLoading(true);
      await signInChild({
        username: username.trim(),
        loginCode: loginCode.trim().toUpperCase(),
      });
      router.replace('/(protected)/(child)/(main)/home');
    } catch (error) {
      toast.error(
        getFriendlyApiErrorMessage(
          error,
          'Usuário ou código inválidos. Confira com seu responsável.',
        ),
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <AuthHeader title="Entrar como filho" />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          <Card variant="elevated" style={styles.card}>
            <View style={styles.iconBadge}>
              <Ionicons
                name={APP_ICONS.points}
                size={IconSize.xl}
                color={Colors.goldDark}
              />
            </View>

            <AppText variant="title" style={styles.center}>
              Hora de entrar!
            </AppText>
            <AppText variant="body" color="textSecondary" style={styles.center}>
              Peça seu nome de usuário e código de acesso para seu responsável.
            </AppText>

            <View style={styles.fields}>
              <Input
                label="Nome de usuário"
                icon={APP_ICONS.profile}
                placeholder="Seu nome de usuário"
                autoCapitalize="none"
                autoCorrect={false}
                value={username}
                onChangeText={setUsername}
                editable={!loading}
              />

              <Input
                label="Código de acesso"
                icon={APP_ICONS.key}
                placeholder="EX: A1B2C3D4"
                autoCapitalize="characters"
                autoCorrect={false}
                maxLength={8}
                value={loginCode}
                onChangeText={(text) => setLoginCode(text.toUpperCase())}
                editable={!loading}
                style={styles.codeInput}
              />
            </View>

            <Button
              title="Entrar na família"
              size="lg"
              fullWidth
              loading={loading}
              haptic
              onPress={() => void handleChildLogin()}
            />
          </Card>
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
  },
  card: {
    padding: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.sm,
  },
  iconBadge: {
    width: 68,
    height: 68,
    borderRadius: Radius.full,
    backgroundColor: Colors.goldSoft,
    borderWidth: 1.5,
    borderColor: Colors.goldBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xxs,
  },
  center: {
    textAlign: 'center',
  },
  fields: {
    width: '100%',
    gap: Spacing.md,
    marginVertical: Spacing.sm,
  },
  codeInput: {
    letterSpacing: 3,
    fontWeight: '700',
  },
});
