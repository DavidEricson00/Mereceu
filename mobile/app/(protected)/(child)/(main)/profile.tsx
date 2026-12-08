import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  getProfileErrorMessage,
  ProfileButton,
  ProfileDetail,
  ProfileInput,
  ProfileSection,
  profileStyles,
} from '@/components/ProfileUI';
import ScreenScrollView from '@/components/Screen';
import {
  AppText,
  Avatar,
  Button,
  ConfirmDialog,
  SheetModal,
  useToast,
} from '@/components/ui';
import { APP_ICONS, Colors, Radius, Spacing } from '@/constants/theme';
import { useChildSession } from '@/hooks/use-child-session';
import type { UpdateChildInput } from '@/schemas/user/update-child.schema';
import {
  deleteChild,
  regenerateChildLoginCode,
  updateChild,
} from '@/services/childService';
import type { UploadImage } from '@/types/upload';
import { pickUploadImage } from '@/utils/imagePicker';

export default function ChildProfileScreen() {
  const { session, refreshSession, signOut } = useChildSession();
  const toast = useToast();

  const [name, setName] = useState(session.user.name);
  const [username, setUsername] = useState(session.user.username);
  const [recoveryEmail, setRecoveryEmail] = useState(
    session.user.recoveryEmail ?? '',
  );
  const [photo, setPhoto] = useState<UploadImage | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const [confirmAction, setConfirmAction] = useState<
    'code' | 'signout' | 'delete' | null
  >(null);
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);

  const isBusy = busy !== null;

  async function handlePickPhoto() {
    try {
      const selected = await pickUploadImage();

      if (selected) {
        setPhoto(selected);
      }
    } catch (error) {
      toast.error(
        getProfileErrorMessage(error, 'Não foi possível selecionar a foto.'),
      );
    }
  }

  async function handleSaveProfile() {
    const payload: UpdateChildInput = {};

    if (name.trim() !== session.user.name) {
      payload.name = name.trim();
    }

    if (username.trim() !== session.user.username) {
      payload.username = username.trim();
    }

    if (
      recoveryEmail.trim() &&
      recoveryEmail.trim() !== session.user.recoveryEmail
    ) {
      payload.recoveryEmail = recoveryEmail.trim();
    }

    if (Object.keys(payload).length === 0 && !photo) {
      setIsEditing(false);
      return;
    }

    try {
      setBusy('profile');
      await updateChild(payload, photo ?? undefined);
      await refreshSession();
      setPhoto(null);
      setIsEditing(false);
      toast.success('Perfil atualizado!');
    } catch (error) {
      toast.error(
        getProfileErrorMessage(error, 'Não foi possível atualizar o perfil.'),
      );
    } finally {
      setBusy(null);
    }
  }

  async function executeRegenerateCode() {
    try {
      setBusy('code');
      const result = await regenerateChildLoginCode();
      setConfirmAction(null);
      setGeneratedCode(result.loginCode);
      toast.success('Novo código de acesso gerado!');
    } catch (error) {
      toast.error(
        getProfileErrorMessage(error, 'Não foi possível gerar um novo código.'),
      );
    } finally {
      setBusy(null);
    }
  }

  async function executeSignOut() {
    setConfirmAction(null);
    await signOut();
    router.replace('/welcome');
  }

  async function executeDeleteAccount() {
    try {
      setBusy('delete');
      await deleteChild();
      setConfirmAction(null);
      await signOut();
      router.replace('/welcome');
    } catch (error) {
      toast.error(
        getProfileErrorMessage(error, 'Não foi possível excluir a conta.'),
      );
    } finally {
      setBusy(null);
    }
  }

  async function handleCopyCode() {
    if (!generatedCode) {
      return;
    }

    await Clipboard.setStringAsync(generatedCode);
    toast.success('Código copiado!');
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScreenScrollView
          style={profileStyles.screen}
          contentContainerStyle={profileStyles.container}
        >
          <View style={styles.avatarHeader}>
            <Avatar
              name={session.user.name}
              uri={photo?.uri ?? session.user.photoUrl}
              size={84}
            />
            <AppText variant="title">{session.user.name}</AppText>
            <AppText variant="body" color="textGray">
              @{session.user.username}
            </AppText>
          </View>

          <ProfileSection title="Meu perfil">
            {isEditing ? (
              <>
                <View style={styles.photoActions}>
                  <Button
                    title={photo ? 'Trocar foto' : 'Escolher foto'}
                    icon={APP_ICONS.camera}
                    variant="secondary"
                    size="sm"
                    disabled={isBusy}
                    onPress={() => void handlePickPhoto()}
                  />
                  {photo ? (
                    <Button
                      title="Remover"
                      variant="ghost"
                      size="sm"
                      disabled={isBusy}
                      onPress={() => setPhoto(null)}
                    />
                  ) : null}
                </View>

                <ProfileInput
                  label="Nome"
                  icon={APP_ICONS.profile}
                  value={name}
                  onChangeText={setName}
                  autoCapitalize="words"
                />
                <ProfileInput
                  label="Nome de usuário"
                  icon={APP_ICONS.profile}
                  value={username}
                  onChangeText={setUsername}
                  autoCapitalize="none"
                />
                <ProfileInput
                  label="E-mail de recuperação"
                  icon={APP_ICONS.mail}
                  value={recoveryEmail}
                  onChangeText={setRecoveryEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  placeholder="Informe um e-mail de recuperação"
                />
                <ProfileButton
                  title="Salvar alterações"
                  onPress={() => void handleSaveProfile()}
                  loading={busy === 'profile'}
                  disabled={isBusy}
                />
                <ProfileButton
                  title="Cancelar"
                  variant="outline"
                  disabled={isBusy}
                  onPress={() => {
                    setName(session.user.name);
                    setUsername(session.user.username);
                    setRecoveryEmail(session.user.recoveryEmail ?? '');
                    setPhoto(null);
                    setIsEditing(false);
                  }}
                />
              </>
            ) : (
              <>
                <ProfileDetail label="Nome" value={session.user.name} />
                <ProfileDetail
                  label="Nome de usuário"
                  value={session.user.username}
                />
                {session.user.recoveryEmail ? (
                  <ProfileDetail
                    label="E-mail de recuperação"
                    value={session.user.recoveryEmail}
                  />
                ) : null}
                <ProfileButton
                  title="Editar perfil"
                  disabled={isBusy}
                  onPress={() => {
                    setName(session.user.name);
                    setUsername(session.user.username);
                    setRecoveryEmail(session.user.recoveryEmail ?? '');
                    setPhoto(null);
                    setIsEditing(true);
                  }}
                />
              </>
            )}
          </ProfileSection>

          <ProfileSection title="Código de acesso">
            <AppText variant="body" color="textSecondary">
              Ao gerar um novo código, o código anterior deixa de funcionar.
            </AppText>
            <ProfileButton
              title="Gerar novo código"
              variant="outline"
              disabled={isBusy}
              loading={busy === 'code'}
              onPress={() => setConfirmAction('code')}
            />
          </ProfileSection>

          <ProfileSection title="Conta">
            <ProfileButton
              title="Sair da conta"
              variant="outline"
              disabled={isBusy}
              onPress={() => setConfirmAction('signout')}
            />
            <ProfileButton
              title="Excluir minha conta"
              variant="danger"
              disabled={isBusy}
              onPress={() => setConfirmAction('delete')}
            />
          </ProfileSection>
        </ScreenScrollView>
      </KeyboardAvoidingView>

      <ConfirmDialog
        visible={confirmAction === 'code'}
        title="Gerar novo código?"
        message="O código de acesso atual vai parar de funcionar imediatamente."
        confirmLabel="Gerar"
        loading={busy === 'code'}
        onConfirm={() => void executeRegenerateCode()}
        onCancel={() => setConfirmAction(null)}
      />

      <ConfirmDialog
        visible={confirmAction === 'signout'}
        title="Sair da conta?"
        message="Você precisará do seu usuário e código para entrar novamente."
        confirmLabel="Sair"
        tone="danger"
        onConfirm={() => void executeSignOut()}
        onCancel={() => setConfirmAction(null)}
      />

      <ConfirmDialog
        visible={confirmAction === 'delete'}
        title="Excluir conta?"
        message="Essa ação é permanente e não pode ser desfeita."
        confirmLabel="Excluir"
        tone="danger"
        loading={busy === 'delete'}
        onConfirm={() => void executeDeleteAccount()}
        onCancel={() => setConfirmAction(null)}
      />

      <SheetModal
        visible={generatedCode !== null}
        title="Novo código de acesso"
        subtitle="Guarde este código com segurança. O anterior não funciona mais."
        onClose={() => setGeneratedCode(null)}
      >
        <View style={styles.codeBox}>
          <AppText variant="display" color="primary" selectable>
            {generatedCode ?? ''}
          </AppText>
        </View>
        <Button
          title="Copiar código"
          icon={APP_ICONS.copy}
          size="lg"
          fullWidth
          haptic
          onPress={() => void handleCopyCode()}
        />
      </SheetModal>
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
  avatarHeader: {
    alignItems: 'center',
    gap: Spacing.xxs,
    marginBottom: Spacing.xs,
  },
  photoActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  codeBox: {
    backgroundColor: Colors.primarySurface,
    borderWidth: 1.5,
    borderColor: Colors.primarySoft,
    borderRadius: Radius.xl,
    paddingVertical: Spacing.lg,
    alignItems: 'center',
  },
});
