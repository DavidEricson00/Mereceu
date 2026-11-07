
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Text } from 'react-native';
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
import { useChildSession } from '@/hooks/use-child-session';
import type { UpdateChildInput } from '@/schemas/user/update-child.schema';
import {
  deleteChild,
  regenerateChildLoginCode,
  updateChild,
} from '@/services/childService';

export default function ChildProfileScreen() {
  const { session, refreshSession, signOut } = useChildSession();

  const [name, setName] = useState(session.user.name);
  const [username, setUsername] = useState(session.user.username);
  const [recoveryEmail, setRecoveryEmail] = useState(
    session.user.recoveryEmail ?? '',
  );
  const [isEditing, setIsEditing] = useState(false);
  const [photo, setPhoto] = useState<UploadImage | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const isBusy = busy !== null;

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

  function handleRegenerateCode() {
    Alert.alert(
      'Regenerar código',
      'O código de acesso atual deixará de funcionar. Deseja continuar?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Regenerar',
          onPress: async () => {
            try {
              setBusy('code');

              const result = await regenerateChildLoginCode();

              Alert.alert(
                'Novo código de acesso',
                `Seu novo código é:\n\n${result.loginCode}\n\nGuarde esse código. O anterior não funcionará mais.`,
              );
            } catch (error) {
              Alert.alert(
                'Erro',
                getProfileErrorMessage(
                  error,
                  'Não foi possível regenerar o código.',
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
              await deleteChild();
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
              label="Nome de usuário"
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
            />
            <ProfileInput
              label="E-mail de recuperação"
              value={recoveryEmail}
              onChangeText={setRecoveryEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder="Informe um e-mail de recuperação"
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
            <ProfileDetail
              label="E-mail de recuperação"
              value={
                session.user.recoveryEmail ??
                'Não disponibilizado pela API'
              }
            />
            {!session.user.recoveryEmail && (
              <Text style={profileStyles.warning}>
                O backend ainda não retorna o e-mail de recuperação
                na consulta do perfil.
              </Text>
            )}
            <ProfileButton
              title="Editar perfil"
              disabled={isBusy}
              onPress={() => {
                setName(session.user.name);
                setUsername(session.user.username);
                setRecoveryEmail(session.user.recoveryEmail ?? '');
                setIsEditing(true);
              }}
            />
          </>
        )}
      </ProfileSection>

      <ProfileSection title="Código de acesso">
        <Text style={profileStyles.warning}>
          Ao regenerar seu código, o código anterior será invalidado.
        </Text>
        <ProfileButton
          title="Regenerar código de acesso"
          variant="outline"
          disabled={isBusy}
          loading={busy === 'code'}
          onPress={handleRegenerateCode}
        />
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
