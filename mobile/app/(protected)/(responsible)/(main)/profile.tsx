
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';
import ProfilePhotoPicker from '@/components/ProfilePhotoPicker';
import type { UploadImage } from '@/types/upload';

import {
  getProfileErrorMessage,
  ProfileButton,
  ProfileDetail,
  ProfileInput,
  ProfileSection,
  profileStyles,
} from '@/components/ProfileUI';
import ScreenScrollView from '@/components/Screen';
import { useResponsibleSession } from '@/hooks/use-responsible-session';
import type { UpdateResponsibleInput } from '@/schemas/user/update-responsible.schema';
import { createChild } from '@/services/childService';
import {
  deleteResponsible,
  updateResponsible,
  updateResponsiblePassword,
} from '@/services/responsibleService';

export default function ResponsibleProfileScreen() {
  const { session, refreshSession, signOut } = useResponsibleSession();

  const [name, setName] = useState(session.user.name);
  const [email, setEmail] = useState(session.user.email);
  const [isEditing, setIsEditing] = useState(false);
  const [photo, setPhoto] = useState<UploadImage | null>(null);

  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showChildForm, setShowChildForm] = useState(false);
  const [childName, setChildName] = useState('');
  const [childUsername, setChildUsername] = useState('');
  const [childRecoveryEmail, setChildRecoveryEmail] = useState('');
  const [childPhoto, setChildPhoto] = useState<UploadImage | null>(null);

  const [busy, setBusy] = useState<string | null>(null);
  const isBusy = busy !== null;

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
      Alert.alert('Sucesso', 'Perfil atualizado com sucesso.');
    } catch (error) {
      Alert.alert(
        'Erro',
        getProfileErrorMessage(error, 'Não foi possível atualizar o perfil.'),
      );
    } finally {
      setBusy(null);
    }
  }

  async function handleChangePassword() {
    if (newPassword !== confirmPassword) {
      Alert.alert('Erro', 'As novas senhas não coincidem.');
      return;
    }

    try {
      setBusy('password');

      await updateResponsiblePassword({
        currentPassword,
        newPassword,
      });

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowPasswordForm(false);

      Alert.alert('Sucesso', 'Senha alterada com sucesso.');
    } catch (error) {
      Alert.alert(
        'Erro',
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

      Alert.alert(
        'Criança cadastrada',
        `Usuário: ${child.username}\n\nCódigo de acesso: ${child.loginCode}\n\nGuarde e compartilhe esse código com a criança. Ele não será exibido novamente nesta tela.`,
      );
    } catch (error) {
      Alert.alert(
        'Erro',
        getProfileErrorMessage(error, 'Não foi possível cadastrar a criança.'),
      );
    } finally {
      setBusy(null);
    }
  }

  function handleSignOut() {
    Alert.alert(
      'Sair da conta',
      'Deseja realmente sair da sua conta?',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Sair',
          style: 'destructive',
          onPress: async () => {
            await signOut();
            router.replace('/welcome');
          },
        },
      ],
    );
  }

  function handleDeleteAccount() {
    Alert.alert(
      'Excluir conta',
      'Deseja excluir sua conta permanentemente? Essa ação não pode ser desfeita.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              setBusy('delete');
              await deleteResponsible();
              await signOut();
              router.replace('/welcome');
            } catch (error) {
              Alert.alert(
                'Erro',
                getProfileErrorMessage(
                  error,
                  'Não foi possível excluir a conta.',
                ),
              );
            } finally {
              setBusy(null);
            }
          },
        },
      ],
    );
  }

  return (
    <ScreenScrollView
      style={profileStyles.screen}
      contentContainerStyle={profileStyles.container}
      keyboardShouldPersistTaps="handled"
    >
      <ProfileSection title="Meu perfil">
        <ProfilePhotoPicker
          currentPhotoUrl={session.user.photoUrl}
          selectedPhoto={photo}
          onPhotoSelected={setPhoto}
          disabled={isBusy || !isEditing}
        />

        {isEditing ? (
          <>
            <ProfileInput
              label="Nome"
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
            />
            <ProfileInput
              label="E-mail"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />
            <ProfileButton
              title="Salvar alterações"
              onPress={handleSaveProfile}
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
                setIsEditing(true);
              }}
            />
          </>
        )}
      </ProfileSection>

      <ProfileSection title="Segurança">
        <ProfileButton
          title={showPasswordForm ? 'Fechar alteração de senha' : 'Alterar senha'}
          variant="outline"
          disabled={isBusy}
          onPress={() => setShowPasswordForm(!showPasswordForm)}
        />

        {showPasswordForm && (
          <>
            <ProfileInput
              label="Senha atual"
              value={currentPassword}
              onChangeText={setCurrentPassword}
              secureTextEntry
            />
            <ProfileInput
              label="Nova senha"
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
            />
            <ProfileInput
              label="Confirmar nova senha"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
            />
            <ProfileButton
              title="Salvar nova senha"
              onPress={handleChangePassword}
              loading={busy === 'password'}
              disabled={isBusy}
            />
          </>
        )}
      </ProfileSection>

      <ProfileSection title="Cadastrar criança">
        <ProfileButton
          title={showChildForm ? 'Fechar cadastro' : 'Cadastrar nova criança'}
          variant="outline"
          disabled={isBusy}
          onPress={() => setShowChildForm(!showChildForm)}
        />

        {showChildForm && (
          <>
            <ProfilePhotoPicker
              selectedPhoto={childPhoto}
              onPhotoSelected={setChildPhoto}
              disabled={isBusy}
            />

            <ProfileInput
              label="Nome da criança"
              value={childName}
              onChangeText={setChildName}
              autoCapitalize="words"
            />
            <ProfileInput
              label="Nome de usuário"
              value={childUsername}
              onChangeText={setChildUsername}
              autoCapitalize="none"
            />
            <ProfileInput
              label="E-mail de recuperação"
              value={childRecoveryEmail}
              onChangeText={setChildRecoveryEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />
            <ProfileButton
              title="Cadastrar criança"
              onPress={handleCreateChild}
              loading={busy === 'child'}
              disabled={isBusy}
            />
          </>
        )}
      </ProfileSection>

      <ProfileSection title="Conta">
        <ProfileButton
          title="Sair da conta"
          variant="outline"
          disabled={isBusy}
          onPress={handleSignOut}
        />
        <ProfileButton
          title="Excluir minha conta"
          variant="danger"
          disabled={isBusy}
          onPress={handleDeleteAccount}
        />
      </ProfileSection>
    </ScreenScrollView>
  );
}
