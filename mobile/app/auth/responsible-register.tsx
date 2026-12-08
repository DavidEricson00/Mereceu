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
import {
  AppText,
  Avatar,
  Button,
  Card,
  Input,
  useToast,
} from '@/components/ui';
import { APP_ICONS, Colors, Spacing, TouchTarget } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import type { UploadImage } from '@/types/upload';
import { pickUploadImage } from '@/utils/imagePicker';

export default function ResponsibleRegisterScreen() {
  const { registerResponsibleAccount } = useAuth();
  const toast = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [photo, setPhoto] = useState<UploadImage | null>(null);
  const [loading, setLoading] = useState(false);

  async function handlePickPhoto() {
    try {
      const selected = await pickUploadImage();

      if (selected) {
        setPhoto(selected);
      }
    } catch (error) {
      toast.error(
        getFriendlyApiErrorMessage(error, 'Não foi possível selecionar a foto.'),
      );
    }
  }

  async function handleRegister() {
    if (
      !name.trim() ||
      !email.trim() ||
      !password.trim() ||
      !confirmPassword.trim()
    ) {
      toast.warning('Preencha todos os campos obrigatórios.');
      return;
    }

    if (password !== confirmPassword) {
      toast.warning('As senhas não coincidem.');
      return;
    }

    try {
      setLoading(true);
      await registerResponsibleAccount(
        { name: name.trim(), email: email.trim(), password },
        photo ?? undefined,
      );
      toast.success('Conta criada! Agora faça login para continuar.');
      router.replace('/auth/responsible-login');
    } catch (error) {
      toast.error(
        getFriendlyApiErrorMessage(error, 'Não foi possível criar a conta.'),
      );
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
              Criar conta
            </AppText>
            <AppText variant="body" color="textSecondary" style={styles.center}>
              Cadastre-se para organizar as tarefas e recompensas da família.
            </AppText>
          </View>

          <Card style={styles.formCard}>
            <View style={styles.photoSection}>
              <Avatar name={name || 'Responsável'} uri={photo?.uri} size={76} />
              <View style={styles.photoActions}>
                <Button
                  title={photo ? 'Trocar foto' : 'Adicionar foto'}
                  icon={APP_ICONS.camera}
                  variant="secondary"
                  size="sm"
                  disabled={loading}
                  onPress={() => void handlePickPhoto()}
                />
                {photo ? (
                  <Button
                    title="Remover"
                    variant="ghost"
                    size="sm"
                    disabled={loading}
                    onPress={() => setPhoto(null)}
                  />
                ) : null}
              </View>
            </View>

            <Input
              label="Nome completo"
              icon={APP_ICONS.profile}
              placeholder="Seu nome completo"
              autoCapitalize="words"
              autoCorrect={false}
              value={name}
              onChangeText={setName}
              editable={!loading}
            />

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
              placeholder="Mínimo 6 caracteres"
              isPassword
              value={password}
              onChangeText={setPassword}
              editable={!loading}
            />

            <Input
              label="Confirmar senha"
              icon={APP_ICONS.lock}
              placeholder="Repita sua senha"
              isPassword
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              editable={!loading}
            />

            <Button
              title="Criar conta"
              size="lg"
              fullWidth
              loading={loading}
              haptic
              onPress={() => void handleRegister()}
              style={styles.submitButton}
            />
          </Card>

          <View style={styles.footerRow}>
            <AppText variant="body" color="textSecondary">
              Já tem conta?
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Voltar para login"
              style={styles.linkButton}
              onPress={() => router.back()}
            >
              <AppText variant="bodyBold" color="primary">
                Entrar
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
  photoSection: {
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  photoActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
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
