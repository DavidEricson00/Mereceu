import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { RemoteImage } from '@/components/RemoteImage';
import { AppText, Button } from '@/components/ui';
import {
  APP_ICONS,
  Colors,
  IconSize,
  Radius,
  Spacing,
  TouchTarget,
} from '@/constants/theme';

interface CompletionProofProps {
  proofUrl: string | null;
  onRefreshUrl: () => Promise<string | null>;
}

export function CompletionProof({
  proofUrl,
  onRefreshUrl,
}: CompletionProofProps) {
  const [visible, setVisible] = useState(false);
  const { height } = useWindowDimensions();

  if (!proofUrl) {
    return (
      <View style={styles.empty}>
        <Ionicons
          name={APP_ICONS.image}
          size={IconSize.md}
          color={Colors.textGray}
        />
        <AppText variant="caption" color="textGray" style={styles.emptyText}>
          Nenhuma comprovação enviada.
        </AppText>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <AppText variant="label" color="textDark">
        Comprovação
      </AppText>

      <RemoteImage
        imageUrl={proofUrl}
        height={180}
        onRefreshUrl={onRefreshUrl}
      />

      <Button
        title="Ver foto em tela cheia"
        variant="ghost"
        size="sm"
        icon={APP_ICONS.expand}
        onPress={() => setVisible(true)}
      />

      <Modal
        visible={visible}
        animationType="fade"
        presentationStyle="fullScreen"
        onRequestClose={() => setVisible(false)}
      >
        <SafeAreaView style={styles.modal}>
          <View style={styles.modalHeader}>
            <AppText variant="subtitle" color="onPrimary">
              Comprovação
            </AppText>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Fechar comprovação"
              onPress={() => setVisible(false)}
              style={styles.closeButton}
            >
              <Ionicons
                name={APP_ICONS.close}
                size={IconSize.lg}
                color={Colors.onPrimary}
              />
            </Pressable>
          </View>

          <View style={styles.modalContent}>
            {visible ? (
              <RemoteImage
                imageUrl={proofUrl}
                height={Math.max(200, height - 180)}
                onRefreshUrl={onRefreshUrl}
                resizeMode="contain"
              />
            ) : null}
          </View>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.sm,
  },
  empty: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    padding: Spacing.sm,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    backgroundColor: Colors.background,
  },
  emptyText: {
    flex: 1,
  },
  modal: {
    flex: 1,
    backgroundColor: Colors.textDark,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  closeButton: {
    minWidth: TouchTarget.min,
    minHeight: TouchTarget.min,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalContent: {
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.sm,
  },
});
