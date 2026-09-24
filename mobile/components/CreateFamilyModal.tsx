import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { Colors } from '@/constants/colors';
import { ApiError } from '@/errors/ApiError';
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
      Alert.alert('Atenção', 'Informe o nome da família.');
      return;
    }

    try {
      setLoading(true);

      await createFamily({
        name: name.trim(),
      });

      setName('');
      onClose();
      onCreated();

      Alert.alert('Família criada!', 'Sua família foi criada com sucesso.');
    } catch (error) {
      const apiError = ApiError.from(error);
      const fieldMessage = apiError.fieldError('name');

      Alert.alert(
        'Erro ao criar família',
        fieldMessage ?? apiError.displayMessage,
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.modalContent}>
          <Text style={styles.title}>Criar Nova Família</Text>

          <Text style={styles.subtitle}>
            Escolha um nome para identificar sua família.
          </Text>

          <Text style={styles.label}>Nome da família</Text>

          <View style={styles.inputWrapper}>
            <Text style={styles.inputIcon}>🏠</Text>

            <TextInput
              style={styles.input}
              placeholder="Ex.: Família Silva"
              placeholderTextColor="#aaa"
              autoCapitalize="words"
              autoCorrect={false}
              value={name}
              onChangeText={setName}
              editable={!loading}
              maxLength={100}
            />
          </View>

          <TouchableOpacity
            style={[
              styles.primaryButton,
              loading && styles.disabledButton,
            ]}
            onPress={handleCreate}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.primaryButtonText}>Criar família</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.cancelButton}
            onPress={handleClose}
            disabled={loading}
          >
            <Text style={styles.cancelButtonText}>Cancelar</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.textDark,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: Colors.textGray,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 24,
  },
  label: {
    fontSize: 13,
    color: Colors.textDark,
    fontWeight: '600',
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 28,
    paddingHorizontal: 12,
    backgroundColor: '#FAFAFA',
    marginBottom: 20,
  },
  inputIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  input: {
    flex: 1,
    height: 48,
    fontSize: 15,
    color: Colors.textDark,
  },
  primaryButton: {
    backgroundColor: Colors.primary,
    borderRadius: 28,
    paddingVertical: 15,
    alignItems: 'center',
  },
  disabledButton: {
    opacity: 0.6,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  cancelButton: {
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  cancelButtonText: {
    color: Colors.textGray,
    fontSize: 15,
    fontWeight: '600',
  },
});