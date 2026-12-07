
import { Ionicons } from '@expo/vector-icons';
import { useRef, useState } from 'react';

import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { RemoteImage } from '@/components/RemoteImage';
import { Colors } from '@/constants/colors';
import type { UploadImage } from '@/types/upload';
import {
  captureUploadImage,
  pickUploadImage,
} from '@/utils/imagePicker';

interface ImageUploadFieldProps {
  image: UploadImage | null;
  existingImageUrl?: string | null;
  removeExistingImage: boolean;
  disabled?: boolean;
  onChange: (image: UploadImage | null) => void;
  onRemoveExistingImage: (remove: boolean) => void;
  onRefreshExistingImage?: () => Promise<string | null>;
  onPickingChange?: (picking: boolean) => void;
  label?: string;
}

export function ImageUploadField({
  image,
  existingImageUrl,
  removeExistingImage,
  disabled = false,
  label = 'Imagem (opcional)',
  onChange,
  onRemoveExistingImage,
  onRefreshExistingImage,
  onPickingChange,
}: ImageUploadFieldProps) {
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [failedUri, setFailedUri] =
    useState<string | null>(null);

  const pickingRef = useRef(false);

  const previewUri =
    image?.uri ??
    (removeExistingImage ? null : existingImageUrl) ??
    null;

  const blocked = disabled || picking;

  async function handlePick(
    source: 'camera' | 'gallery' = 'gallery',
  ) {
    if (disabled || pickingRef.current) {
      return;
    }

    pickingRef.current = true;
    setPicking(true);
    onPickingChange?.(true);
    setError(null);

    try {
      const selected =
        source === 'camera'
          ? await captureUploadImage()
          : await pickUploadImage();

      if (!selected) {
        return;
      }

      setFailedUri(null);
      onRemoveExistingImage(false);
      onChange(selected);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Não foi possível selecionar a imagem.',
      );
    } finally {
      pickingRef.current = false;
      setPicking(false);
      onPickingChange?.(false);
    }
  }

  function handleRemove() {
    onChange(null);
    onRemoveExistingImage(Boolean(existingImageUrl));
    setFailedUri(null);
    setError(null);
  }

  function handleRestore() {
    onChange(null);
    onRemoveExistingImage(false);
    setFailedUri(null);
    setError(null);
  }

  return (
    <View style={styles.container}>
      <Text style={styles.label}>
        {label}
      </Text>

      <Pressable
        style={styles.preview}
        onPress={() => void handlePick()}
        disabled={blocked}
        accessibilityRole="button"
        accessibilityLabel="Selecionar imagem"
      >
        {picking ? (
          <ActivityIndicator
            size="large"
            color={Colors.primary}
          />
        ) : image && failedUri !== image.uri ? (
          <Image
            source={{ uri: image.uri }}
            style={styles.image}
            resizeMode="cover"
            onError={() => setFailedUri(image.uri)}
          />
        ) : !image &&
          !removeExistingImage &&
          existingImageUrl ? (
          <RemoteImage
            imageUrl={existingImageUrl}
            height={180}
            onRefreshUrl={onRefreshExistingImage}
          />
        ) : (
          <View style={styles.placeholder}>
            <Ionicons
              name="image-outline"
              size={42}
              color={Colors.textGray}
            />

            <Text style={styles.placeholderText}>
              {previewUri
                ? 'Imagem indisponível'
                : 'Selecionar imagem'}
            </Text>
          </View>
        )}
      </Pressable>

      <Text style={styles.hint}>
        JPEG, PNG ou WebP. Máximo de 5 MB.
      </Text>

      <View style={styles.actions}>
        <Pressable
          style={styles.button}
          onPress={() => void handlePick('camera')}
          disabled={blocked}
          accessibilityRole="button"
          accessibilityLabel="Tirar foto"
        >
          <Ionicons
            name="camera-outline"
            size={18}
            color={Colors.primary}
          />

          <Text style={styles.buttonText}>
            Tirar foto
          </Text>
        </Pressable>
        <Pressable
          style={styles.button}
          onPress={() => void handlePick()}
          disabled={blocked}
        >
          <Ionicons
            name="image-outline"
            size={18}
            color={Colors.primary}
          />

          <Text style={styles.buttonText}>
            Galeria
          </Text>
        </Pressable>

        {previewUri && (
          <Pressable
            style={styles.button}
            onPress={handleRemove}
            disabled={blocked}
          >
            <Ionicons
              name="trash-outline"
              size={18}
              color="#B42318"
            />

            <Text style={styles.removeText}>
              Remover
            </Text>
          </Pressable>
        )}
      </View>

      {existingImageUrl &&
        (removeExistingImage || image !== null) && (
          <Pressable
            onPress={handleRestore}
            disabled={blocked}
          >
            <Text style={styles.restoreText}>
              Restaurar imagem original
            </Text>
          </Pressable>
        )}

      {error && (
        <Text style={styles.error}>
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 10,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textDark,
  },
  preview: {
    height: 180,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: '#F8FAFF',
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    alignItems: 'center',
    gap: 8,
  },
  placeholderText: {
    fontSize: 14,
    color: Colors.textGray,
  },
  hint: {
    fontSize: 12,
    color: Colors.textGray,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
  },
  buttonText: {
    color: Colors.primary,
    fontWeight: '600',
    fontSize: 14,
  },
  removeText: {
    color: '#B42318',
    fontWeight: '600',
    fontSize: 14,
  },
  restoreText: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: '500',
  },
  error: {
    color: '#B42318',
    fontSize: 13,
  },
});
