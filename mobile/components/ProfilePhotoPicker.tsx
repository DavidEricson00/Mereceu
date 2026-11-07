import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';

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

  async function handleSelectPhoto() {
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

      if (result.canceled) {
        return;
      }

      const asset = result.assets[0];

      if (!asset) {
        return;
      }

      const mimeType = asset.mimeType?.toLowerCase();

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
        {previewUri ? (
          <Image
            source={{ uri: previewUri }}
            style={styles.image}
            resizeMode="cover"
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
          previewUri ? 'Substituir foto de perfil' : 'Selecionar foto de perfil'
        }
        disabled={disabled}
        onPress={handleSelectPhoto}
        style={({ pressed }) => [
          styles.selectButton,
          (disabled || pressed) && styles.buttonDisabled,
        ]}
      >
        <Ionicons
          name="images-outline"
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
});