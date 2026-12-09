import { router } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OneTimeCodeModal } from '@/components/OneTimeCodeModal';
import { PhotoActionButtons } from '@/components/PhotoActionButtons';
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
  ConfirmDialog,
  useToast,
} from '@/components/ui';
import { APP_ICONS, Colors, Spacing } from '@/constants/theme';
import { ApiError } from '@/errors/ApiError';
import { useResponsibleSession } from '@/hooks/use-responsible-session';
import type { UpdateResponsibleInput } from '@/schemas/user/update-responsible.schema';
import { createChild } from '@/services/childService';
import {
  deleteResponsible,
  updateResponsible,
  updateResponsiblePassword,
} from '@/services/responsibleService';
import type { UploadImage } from '@/types/upload';
import { captureUploadImage, pickUploadImage } from '@/utils/imagePicker';

export default function ResponsibleProfileScreen() {
  const { session, refreshSession, signOut } = useResponsibleSession();
  const toast = useToast();

  const [name, setName] = useState(session.user.name);
  const [email, setEmail] = useState(session.user.email);
  const [photo, setPhoto] = useState<UploadImage | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showChildForm, setShowChildForm] = useState(false);
  const [childName, setChildName] = useState('');
  const [childUsername, setChildUsername] = useState('');
  const [childRecoveryEmail, setChildRecoveryEmail] = useState('');
  const [childPhoto, setChildPhoto] = useState<UploadImage | null>(null);

  const [createdChild, setCreatedChild] = useState<{
    username: string;
    loginCode: string;
  } | null>(null);
  const [confirmAction, setConfirmAction] = useState<
    'signout' | 'delete' | null
  >(null);

  const [busy, setBusy] = useState<string | null>(null);
  const isBusy = busy !== null;

  async function handlePickPhoto(
    target: 'self' | 'child',
    source: 'camera' | 'gallery',
  ) {
    try {
      const selected =
        source === 'camera'
          ? await captureUploadImage()
          : await pickUploadImage();

      if (!selected) {
        return;
      }

      if (target === 'self') {
        setPhoto(selected);
      } else {
        setChildPhoto(selected);
      }
    } catch (error) {
      toast.error(
        getProfileErrorMessage(error, 'Não foi possível selecionar a foto.'),
      );
    }
  }

  async function handleSaveProfile() {
    const payload: UpdateResponsibleInput = {};

    if (name.trim() !== session.user.name) {
      payload.name = name.trim();
    }

    if (email.trim() !== session.user.email) {
      payload.email = email.trim();
    }

    if (Object.keys(payload).length === 0 && !photo) {
      setIsEditing(false);
      return;
    }

    try {
      setBusy('profile');
      await updateResponsible(payload, photo ?? undefined);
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

  async function handleChangePassword() {
    if (newPassword !== confirmPassword) {
      toast.warning('As novas senhas não coincidem.');
      return;
    }

    try {
      setBusy('password');
      await updateResponsiblePassword({ currentPassword, newPassword });

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowPasswordForm(false);
      toast.success('Senha alterada com sucesso!');
    } catch (error) {
      toast.error(
        getProfileErrorMessage(error, 'Não foi possível alterar a senha.'),
      );
    } finally {
      setBusy(null);
    }
  }

  async function handleCreateChild() {
    try {
      setBusy('child');

      const child = await createChild(
        {
          name: childName,
          username: childUsername,
          recoveryEmail: childRecoveryEmail,
        },
        childPhoto ?? undefined,
      );

      setChildName('');
      setChildUsername('');
      setChildRecoveryEmail('');
      setChildPhoto(null);
      setShowChildForm(false);
      setCreatedChild({ username: child.username, loginCode: child.loginCode });
      toast.success('Criança cadastrada!');
    } catch (error) {
      toast.error(
        getProfileErrorMessage(error, 'Não foi possível cadastrar a criança.'),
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
      await deleteResponsible();
      setConfirmAction(null);
      await signOut();
      router.replace('/welcome');
    } catch (error) {
      setConfirmAction(null);

      if (
        error instanceof ApiError &&
        error.statusCode === 409 &&
        error.details?.families &&
        error.details.families.length > 0
      ) {
        const names = error.details.families.map((f) => f.name).join(', ');
        toast.error(
          `Transfira a administração ou exclua antes: ${names}.`,
          'Você ainda administra famílias',
        );
      } else {
        toast.error(
          getProfileErrorMessage(error, 'Não foi possível excluir a conta.'),
        );
      }
    } finally {
      setBusy(null);
    }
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
              {session.user.email}
            </AppText>
          </View>

          <ProfileSection title="Meu perfil">
            {isEditing ? (
              <>
                <PhotoActionButtons
                  hasImage={Boolean(photo)}
                  disabled={isBusy}
                  onCamera={() => void handlePickPhoto('self', 'camera')}
                  onGallery={() => void handlePickPhoto('self', 'gallery')}
                  onRemove={() => setPhoto(null)}
                />

                <ProfileInput
                  label="Nome"
                  icon={APP_ICONS.profile}
                  value={name}
                  onChangeText={setName}
                  autoCapitalize="words"
                />
                <ProfileInput
                  label="E-mail"
                  icon={APP_ICONS.mail}
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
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
                    setEmail(session.user.email);
                    setPhoto(null);
                    setIsEditing(false);
                  }}
                />
              </>
            ) : (
              <>
                <ProfileDetail label="Nome" value={session.user.name} />
                <ProfileDetail label="E-mail" value={session.user.email} />
                <ProfileButton
                  title="Editar perfil"
                  disabled={isBusy}
                  onPress={() => {
                    setName(session.user.name);
                    setEmail(session.user.email);
                    setPhoto(null);
                    setIsEditing(true);
                  }}
                />
              </>
            )}
          </ProfileSection>

          <ProfileSection title="Segurança">
            <ProfileButton
              title={
                showPasswordForm
                  ? 'Fechar alteração de senha'
                  : 'Alterar senha'
              }
              variant="outline"
              disabled={isBusy}
              onPress={() => setShowPasswordForm(!showPasswordForm)}
            />

            {showPasswordForm ? (
              <>
                <ProfileInput
                  label="Senha atual"
                  icon={APP_ICONS.lock}
                  value={currentPassword}
                  onChangeText={setCurrentPassword}
                  isPassword
                />
                <ProfileInput
                  label="Nova senha"
                  icon={APP_ICONS.lock}
                  value={newPassword}
                  onChangeText={setNewPassword}
                  isPassword
                />
                <ProfileInput
                  label="Confirmar nova senha"
                  icon={APP_ICONS.lock}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  isPassword
                />
                <ProfileButton
                  title="Salvar nova senha"
                  onPress={() => void handleChangePassword()}
                  loading={busy === 'password'}
                  disabled={isBusy}
                />
              </>
            ) : null}
          </ProfileSection>

          <ProfileSection title="Cadastrar criança">
            <ProfileButton
              title={
                showChildForm ? 'Fechar cadastro' : 'Cadastrar nova criança'
              }
              variant="outline"
              disabled={isBusy}
              onPress={() => setShowChildForm(!showChildForm)}
            />

            {showChildForm ? (
              <>
                <View style={styles.childPhotoSection}>
                  <Avatar
                    name={childName || 'Criança'}
                    uri={childPhoto?.uri}
                    size={64}
                  />
                  <PhotoActionButtons
                    hasImage={Boolean(childPhoto)}
                    disabled={isBusy}
                    onCamera={() => void handlePickPhoto('child', 'camera')}
                    onGallery={() => void handlePickPhoto('child', 'gallery')}
                    onRemove={() => setChildPhoto(null)}
                  />
                </View>

                <ProfileInput
                  label="Nome da criança"
                  icon={APP_ICONS.profile}
                  value={childName}
                  onChangeText={setChildName}
                  autoCapitalize="words"
                />
                <ProfileInput
                  label="Nome de usuário"
                  icon={APP_ICONS.profile}
                  value={childUsername}
                  onChangeText={setChildUsername}
                  autoCapitalize="none"
                />
                <ProfileInput
                  label="E-mail de recuperação"
                  icon={APP_ICONS.mail}
                  value={childRecoveryEmail}
                  onChangeText={setChildRecoveryEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
                <ProfileButton
                  title="Cadastrar criança"
                  onPress={() => void handleCreateChild()}
                  loading={busy === 'child'}
                  disabled={isBusy}
                />
              </>
            ) : null}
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
        visible={confirmAction === 'signout'}
        title="Sair da conta?"
        message="Você poderá entrar novamente com seu e-mail e senha."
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

      <OneTimeCodeModal
        visible={createdChild !== null}
        title="Criança cadastrada!"
        subtitle="Compartilhe estes dados para a criança acessar o aplicativo."
        username={createdChild?.username}
        code={createdChild?.loginCode ?? null}
        copyLabel="Copiar usuário e código"
        onClose={() => setCreatedChild(null)}
      />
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
  childPhotoSection: {
    alignItems: 'center',
    gap: Spacing.sm,
  },
});
