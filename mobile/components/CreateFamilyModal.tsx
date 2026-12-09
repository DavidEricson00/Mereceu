import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { getFriendlyApiErrorMessage } from '@/api/error-messages';
import { Button, Input, SheetModal, useToast } from '@/components/ui';
import { APP_ICONS, Spacing } from '@/constants/theme';
import { createFamily } from '@/services/familyService';

interface CreateFamilyModalProps {
  visible: boolean;
  onClose: () => void;
  onCreated: () => void;
}

export function CreateFamilyModal({
  visible,
  onClose,
  onCreated,
}: CreateFamilyModalProps) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);

  function handleClose() {
    if (loading) {
      return;
    }

    setName('');
    onClose();
  }

  async function handleCreate() {
    if (!name.trim()) {
      toast.warning('Informe o nome da família.');
      return;
    }

    try {
      setLoading(true);
      await createFamily({ name: name.trim() });
      setName('');
      onClose();
      onCreated();
      toast.success('Família criada com sucesso!');
    } catch (error) {
      toast.error(
        getFriendlyApiErrorMessage(error, 'Não foi possível criar a família.'),
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <SheetModal
      visible={visible}
      title="Criar nova família"
      subtitle="Escolha um nome para identificar sua família."
      onClose={handleClose}
    >
      <Input
        label="Nome da família"
        icon={APP_ICONS.home}
        placeholder="Ex.: Família Silva"
        autoCapitalize="words"
        autoCorrect={false}
        value={name}
        onChangeText={setName}
        editable={!loading}
        maxLength={100}
      />

      <View style={styles.actions}>
        <Button
          title="Criar família"
          size="lg"
          fullWidth
          loading={loading}
          haptic
          onPress={() => void handleCreate()}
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
