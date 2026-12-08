import { Ionicons } from '@expo/vector-icons';
import { useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { RemoteImage } from '@/components/RemoteImage';
import { AppText, Button, SkeletonBox } from '@/components/ui';
import {
  APP_ICONS,
  Colors,
  IconSize,
  Radius,
  Spacing,
} from '@/constants/theme';
import type { UploadImage } from '@/types/upload';
import { captureUploadImage, pickUploadImage } from '@/utils/imagePicker';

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
  const [failedUri, setFailedUri] = useState<string | null>(null);

  const pickingRef = useRef(false);

  const previewUri =
    image?.uri ??
    (removeExistingImage ? null : existingImageUrl) ??
    null;

  const blocked = disabled || picking;

  async function handlePick(source: 'camera' | 'gallery' = 'gallery') {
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
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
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
      <AppText variant="label" color="textDark">
        {label}
      </AppText>

      <Pressable
        style={styles.preview}
        onPress={() => void handlePick()}
        disabled={blocked}
        accessibilityRole="button"
        accessibilityLabel="Selecionar imagem"
      >
        {picking ? (
          <SkeletonBox width="100%" height={180} borderRadius={Radius.lg} />
        ) : image && failedUri !== image.uri ? (
          <Image
            source={{ uri: image.uri }}
            style={styles.image}
            resizeMode="cover"
            onError={() => setFailedUri(image.uri)}
          />
        ) : !image && !removeExistingImage && existingImageUrl ? (
          <RemoteImage
            imageUrl={existingImageUrl}
            height={180}
            onRefreshUrl={onRefreshExistingImage}
          />
        ) : (
          <View style={styles.placeholder}>
            <View style={styles.placeholderIcon}>
              <Ionicons
                name={APP_ICONS.image}
                size={IconSize.lg}
                color={Colors.primary}
              />
            </View>

            <AppText variant="caption" color="textGray">
              {previewUri ? 'Imagem indisponível' : 'Toque para escolher uma imagem'}
            </AppText>
          </View>
        )}
      </Pressable>

      <AppText variant="caption" color="textGray">
        JPEG, PNG ou WebP. Máximo de 5 MB.
      </AppText>

      <View style={styles.actions}>
        <Button
          title="Câmera"
          variant="secondary"
          size="sm"
          icon={APP_ICONS.camera}
          disabled={blocked}
          onPress={() => void handlePick('camera')}
          style={styles.actionButton}
        />

        <Button
          title="Galeria"
          variant="secondary"
          size="sm"
          icon={APP_ICONS.image}
          disabled={blocked}
          onPress={() => void handlePick('gallery')}
          style={styles.actionButton}
        />

        {previewUri ? (
          <Button
            title="Remover"
            variant="danger"
            size="sm"
            icon={APP_ICONS.trash}
            disabled={blocked}
            onPress={handleRemove}
          />
        ) : null}
      </View>

      {existingImageUrl && (removeExistingImage || image !== null) ? (
        <Button
          title="Restaurar imagem original"
          variant="ghost"
          size="sm"
          disabled={blocked}
          onPress={handleRestore}
        />
      ) : null}

      {error ? (
        <AppText variant="caption" color="danger">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.xs,
  },
  preview: {
    height: 180,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderStyle: 'dashed',
    backgroundColor: Colors.surface,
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
    gap: Spacing.xs,
    padding: Spacing.md,
  },
  placeholderIcon: {
    width: 52,
    height: 52,
    borderRadius: Radius.full,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  actionButton: {
    flex: 1,
  },
});
