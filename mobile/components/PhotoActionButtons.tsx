import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui';
import { APP_ICONS, Spacing } from '@/constants/theme';

export interface PhotoActionButtonsProps {
  hasImage: boolean;
  disabled?: boolean;
  onCamera: () => void;
  onGallery: () => void;
  onRemove?: () => void;
}

export function PhotoActionButtons({
  hasImage,
  disabled = false,
  onCamera,
  onGallery,
  onRemove,
}: PhotoActionButtonsProps) {
  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <Button
          title="Câmera"
          variant="secondary"
          size="md"
          icon={APP_ICONS.camera}
          disabled={disabled}
          onPress={onCamera}
          style={styles.halfButton}
        />
        <Button
          title="Galeria"
          variant="secondary"
          size="md"
          icon={APP_ICONS.image}
          disabled={disabled}
          onPress={onGallery}
          style={styles.halfButton}
        />
      </View>

      {hasImage && onRemove ? (
        <Button
          title="Remover"
          variant="danger"
          size="md"
          icon={APP_ICONS.trash}
          fullWidth
          disabled={disabled}
          onPress={onRemove}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.xs,
    width: '100%',
  },
  topRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
    width: '100%',
  },
  halfButton: {
    flex: 1,
  },
});
