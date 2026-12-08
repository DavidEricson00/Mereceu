import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';

import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import {
  SafeAreaView,
} from 'react-native-safe-area-context';

import { Colors } from '@/constants/colors';
import { RemoteImage } from '@/components/RemoteImage';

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
          name="image-outline"
          size={24}
          color={Colors.textGray}
        />

        <Text style={styles.emptyText}>
          Nenhuma comprovação enviada.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.label}>
        Comprovação
      </Text>

      <RemoteImage
        imageUrl={proofUrl}
        height={180}
        onRefreshUrl={onRefreshUrl}
      />

      <Pressable
        accessibilityRole="button"
        onPress={() => setVisible(true)}
        style={styles.expandButton}
      >
        <Ionicons
          name="expand-outline"
          size={19}
          color={Colors.primary}
        />

        <Text style={styles.expandText}>
          Abrir em tela cheia
        </Text>
      </Pressable>

      <Modal
        visible={visible}
        animationType="fade"
        presentationStyle="fullScreen"
        onRequestClose={() => setVisible(false)}
      >
        <SafeAreaView style={styles.modal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              Comprovação
            </Text>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Fechar comprovação"
              onPress={() => setVisible(false)}
              hitSlop={12}
            >
              <Ionicons
                name="close"
                size={30}
                color="#FFFFFF"
              />
            </Pressable>
          </View>

          <View style={styles.modalContent}>
            {visible && (
              <RemoteImage
                imageUrl={proofUrl}
                height={Math.max(200, height - 180)}
                onRefreshUrl={onRefreshUrl}
                resizeMode="contain"
              />
            )}
          </View>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 10,
  },

  label: {
    color: Colors.textDark,
    fontSize: 15,
    fontWeight: '600',
  },

  empty: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 10,
    backgroundColor: Colors.background,
  },

  emptyText: {
    flex: 1,
    fontSize: 13,
    color: Colors.textGray,
  },

  expandButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
  },

  expandText: {
    color: Colors.primary,
    fontWeight: '600',
    fontSize: 14,
  },

  modal: {
    flex: 1,
    backgroundColor: '#101010',
  },

  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
  },

  modalTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },

  modalContent: {
    flex: 1,
    justifyContent: 'center',
    padding: 12,
  },
});