import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { getFriendlyApiErrorMessage } from '@/api/error-messages';
import { Button, Input, SheetModal, useToast } from '@/components/ui';
import { APP_ICONS, Spacing } from '@/constants/theme';
import { ApiError } from '@/errors/ApiError';
import { joinFamily } from '@/services/familyService';

interface JoinFamilyModalProps {
  visible: boolean;
  onClose: () => void;
  onJoined: () => void;
}

export function JoinFamilyModal({
  visible,
  onClose,
  onJoined,
}: JoinFamilyModalProps) {
  const toast = useToast();
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);

  function handleClose() {
    if (loading) {
      return;
    }

    setInviteCode('');
    onClose();
  }

  async function handleJoin() {
    if (!inviteCode.trim()) {
      toast.warning('Informe o código do convite.');
      return;
    }

    try {
      setLoading(true);
      await joinFamily({ inviteCode: inviteCode.trim().toUpperCase() });
      setInviteCode('');
      onClose();
      onJoined();
      toast.success('Você entrou na família!');
    } catch (error) {
      if (error instanceof ApiError && error.statusCode === 404) {
        toast.error(
          'Não foi possível encontrar a família. Confira o código e tente de novo.',
        );
      } else {
        toast.error(
          getFriendlyApiErrorMessage(
            error,
            'Não foi possível entrar na família.',
          ),
        );
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <SheetModal
      visible={visible}
      title="Entrar em uma família"
      subtitle="Digite o código de convite compartilhado pelo responsável."
      onClose={handleClose}
    >
      <Input
        label="Código do convite"
        icon={APP_ICONS.key}
        placeholder="Digite o código"
        autoCapitalize="characters"
        autoCorrect={false}
        value={inviteCode}
        onChangeText={(text) => setInviteCode(text.toUpperCase())}
        editable={!loading}
        maxLength={30}
      />

      <View style={styles.actions}>
        <Button
          title="Entrar na família"
          size="lg"
          fullWidth
          loading={loading}
          haptic
          onPress={() => void handleJoin()}
        />
        <Button
          title="Cancelar"
          variant="ghost"
          fullWidth
          disabled={loading}
          onPress={handleClose}
        />
      </View>
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  actions: {
    gap: Spacing.xs,
    marginTop: Spacing.xs,
  },
});
