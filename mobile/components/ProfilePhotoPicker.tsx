
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import {
  Alert,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Colors } from '@/constants/colors';
import type { UploadImage } from '@/types/upload';

interface ProfilePhotoPickerProps {
  currentPhotoUrl?: string | null;
  selectedPhoto: UploadImage | null;
  onPhotoSelected: (photo: UploadImage | null) => void;
  disabled?: boolean;
}

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
];

export default function ProfilePhotoPicker({
  currentPhotoUrl,
  selectedPhoto,
  onPhotoSelected,
  disabled = false,
}: ProfilePhotoPickerProps) {
  const previewUri = selectedPhoto?.uri ?? currentPhotoUrl ?? null;

  const [imageError, setImageError] = useState(false);
  const [showPhotoMenu, setShowPhotoMenu] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [previewUri]);

  function handleImageSelected(
    asset: ImagePicker.ImagePickerAsset,
    defaultMimeType?: string,
  ) {
    const mimeType =
      asset.mimeType?.toLowerCase() ?? defaultMimeType;

    if (!mimeType || !ALLOWED_MIME_TYPES.includes(mimeType)) {
      Alert.alert(
        'Formato não suportado',
        'Selecione uma imagem JPEG, PNG ou WebP.',
      );
      return;
    }

    if (asset.fileSize && asset.fileSize > MAX_FILE_SIZE) {
      Alert.alert(
        'Imagem muito grande',
        'A imagem deve possuir no máximo 5 MB.',
      );
      return;
    }

    const extension =
      mimeType === 'image/jpeg'
        ? 'jpg'
        : mimeType === 'image/png'
          ? 'png'
          : 'webp';

    const fileName =
      asset.fileName?.trim() || `profile-photo.${extension}`;

    onPhotoSelected({
      uri: asset.uri,
      name: fileName,
      type: mimeType,
    });
  }

  async function handleTakePhoto() {
    if (disabled) return;

    setShowPhotoMenu(false);

    try {
      const permission =
        await ImagePicker.requestCameraPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Permissão necessária',
          'Permita o acesso à câmera para tirar uma foto.',
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.8,
      });

      if (result.canceled) return;

      const asset = result.assets[0];

      if (asset) {
        handleImageSelected(asset, 'image/jpeg');
      }
    } catch {
      Alert.alert(
        'Erro',
        'Não foi possível tirar a foto.',
      );
    }
  }

  async function handleSelectPhoto() {
    if (disabled) return;

    setShowPhotoMenu(false);

    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Permissão necessária',
          'Permita o acesso à galeria para selecionar uma foto.',
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 1,
      });

      if (result.canceled) return;

      const asset = result.assets[0];

      if (asset) {
        handleImageSelected(asset);
      }
    } catch {
      Alert.alert(
        'Erro',
        'Não foi possível selecionar a imagem.',
      );
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.preview}>
        {previewUri && !imageError ? (
          <Image
            source={{ uri: previewUri }}
            style={styles.image}
            resizeMode="cover"
            onError={() => setImageError(true)}
          />
        ) : (
          <Ionicons
            name="person"
            size={52}
            color={Colors.textGray}
          />
        )}
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          previewUri
            ? 'Substituir foto de perfil'
            : 'Selecionar foto de perfil'
        }
        disabled={disabled}
        onPress={() => setShowPhotoMenu(true)}
        style={({ pressed }) => [
          styles.selectButton,
          (disabled || pressed) && styles.buttonDisabled,
        ]}
      >
        <Ionicons
          name="camera-outline"
          size={18}
          color={Colors.primary}
        />

        <Text style={styles.selectButtonText}>
          {previewUri ? 'Substituir foto' : 'Selecionar foto'}
        </Text>
      </Pressable>

      {selectedPhoto && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cancelar seleção da foto"
          disabled={disabled}
          onPress={() => onPhotoSelected(null)}
          style={({ pressed }) => [
            styles.removeButton,
            (disabled || pressed) && styles.buttonDisabled,
          ]}
        >
          <Text style={styles.removeButtonText}>
            Cancelar seleção
          </Text>
        </Pressable>
      )}

      <Text style={styles.hint}>
        JPEG, PNG ou WebP. Máximo de 5 MB.
      </Text>

      <Modal
        visible={showPhotoMenu && !disabled}
        transparent
        animationType="fade"
        onRequestClose={() => setShowPhotoMenu(false)}
      >
        <View style={styles.modalContainer}>
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setShowPhotoMenu(false)}
            accessibilityLabel="Fechar menu de fotos"
          />

          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              Foto de perfil
            </Text>

            <Text style={styles.modalSubtitle}>
              Como deseja adicionar sua foto?
            </Text>

            <Pressable
              accessibilityRole="button"
              onPress={() => {
                void handleTakePhoto();
              }}
              style={({ pressed }) => [
                styles.modalOption,
                pressed && styles.optionPressed,
              ]}
            >
              <Ionicons
                name="camera-outline"
                size={22}
                color={Colors.primary}
              />
              <Text style={styles.modalOptionText}>
                Tirar foto
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={() => {
                void handleSelectPhoto();
              }}
              style={({ pressed }) => [
                styles.modalOption,
                pressed && styles.optionPressed,
              ]}
            >
              <Ionicons
                name="images-outline"
                size={22}
                color={Colors.primary}
              />
              <Text style={styles.modalOptionText}>
                Escolher da galeria
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={() => setShowPhotoMenu(false)}
              style={({ pressed }) => [
                styles.cancelButton,
                pressed && styles.optionPressed,
              ]}
            >
              <Text style={styles.cancelButtonText}>
                Cancelar
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 10,
  },

  preview: {
    width: 112,
    height: 112,
    borderRadius: 56,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },

  image: {
    width: '100%',
    height: '100%',
  },

  selectButton: {
    minHeight: 42,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },

  selectButtonText: {
    color: Colors.primary,
    fontSize: 14,
    fontWeight: '700',
  },

  removeButton: {
    paddingHorizontal: 12,
    paddingVertical: 4,
  },

  removeButtonText: {
    color: '#B42318',
    fontSize: 13,
    fontWeight: '600',
  },

  buttonDisabled: {
    opacity: 0.5,
  },

  hint: {
    color: Colors.textGray,
    fontSize: 12,
    textAlign: 'center',
  },

  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },

  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },

  modalContent: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 22,
    gap: 12,
  },

  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.textDark,
    textAlign: 'center',
  },

  modalSubtitle: {
    fontSize: 14,
    color: Colors.textGray,
    textAlign: 'center',
    marginBottom: 8,
  },

  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 54,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
  },

  modalOptionText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textDark,
  },

  optionPressed: {
    opacity: 0.65,
  },

  cancelButton: {
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },

  cancelButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textGray,
  },
});
