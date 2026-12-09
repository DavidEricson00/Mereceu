import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppText,
  Button,
  ConfirmDialog,
  SheetModal,
  useToast,
} from '@/components/ui';
import {
  APP_ICONS,
  Colors,
  IconSize,
  Radius,
  Spacing,
} from '@/constants/theme';

export interface OneTimeCodeModalProps {
  visible: boolean;
  title: string;
  subtitle: string;
  code: string | null;
  username?: string | null;
  copyLabel?: string;
  onClose: () => void;
}

export function OneTimeCodeModal({
  visible,
  title,
  subtitle,
  code,
  username,
  copyLabel = 'Copiar código',
  onClose,
}: OneTimeCodeModalProps) {
  const toast = useToast();
  const [hasCopied, setHasCopied] = useState(false);
  const [confirmCloseVisible, setConfirmCloseVisible] = useState(false);

  useEffect(() => {
    if (visible) {
      setHasCopied(false);
      setConfirmCloseVisible(false);
    }
  }, [visible, code]);

  async function copyToClipboard(): Promise<boolean> {
    if (!code) {
      return false;
    }

    const textToCopy = username
      ? `Usuário: ${username}\nCódigo: ${code}`
      : code;

    try {
      await Clipboard.setStringAsync(textToCopy);
      setHasCopied(true);
      toast.success(
        username ? 'Usuário e código copiados!' : 'Código copiado!',
      );
      return true;
    } catch {
      toast.error('Não foi possível copiar o código.');
      return false;
    }
  }

  function handleRequestClose() {
    if (hasCopied) {
      onClose();
      return;
    }

    setConfirmCloseVisible(true);
  }

  async function handleCopyAndClose() {
    const copied = await copyToClipboard();
    setConfirmCloseVisible(false);
    if (copied) {
      onClose();
    }
  }

  function handleForceClose() {
    setConfirmCloseVisible(false);
    onClose();
  }

  return (
    <>
      <SheetModal
        visible={visible}
        title={title}
        subtitle={subtitle}
        onClose={handleRequestClose}
      >
        <View style={styles.warningBanner}>
          <Ionicons
            name={APP_ICONS.warning}
            size={IconSize.md}
            color={Colors.goldDark}
          />
          <AppText
            variant="caption"
            color="goldDark"
            style={styles.warningText}
          >
            Este código aparece apenas uma vez e não poderá ser visto novamente
            depois de fechar esta janela.
          </AppText>
        </View>

        <View style={styles.codeBox}>
          {username ? (
            <View style={styles.fieldRow}>
              <AppText variant="caption" color="textGray">
                Usuário
              </AppText>
              <AppText variant="bodyBold" selectable>
                {username}
              </AppText>
            </View>
          ) : null}

          <View style={styles.fieldRow}>
            <AppText variant="caption" color="textGray">
              Código de acesso
            </AppText>
            <AppText
              variant="display"
              color="primary"
              selectable
              style={styles.codeText}
            >
              {code ?? ''}
            </AppText>
          </View>
        </View>

        <View style={styles.actions}>
          <Button
            title={hasCopied ? 'Código copiado' : copyLabel}
            icon={hasCopied ? APP_ICONS.success : APP_ICONS.copy}
            variant={hasCopied ? 'secondary' : 'primary'}
            size="lg"
            fullWidth
            haptic
            onPress={() => void copyToClipboard()}
          />

          <Button
            title="Fechar"
            variant="ghost"
            fullWidth
            onPress={handleRequestClose}
          />
        </View>
      </SheetModal>

      <ConfirmDialog
        visible={confirmCloseVisible}
        title="Fechar sem copiar?"
        message="Este código não será exibido novamente. Se fechar agora sem anotar ou copiar, será preciso gerar um novo código."
        confirmLabel="Copiar e fechar"
        cancelLabel="Fechar mesmo assim"
        tone="gold"
        onConfirm={() => void handleCopyAndClose()}
        onCancel={handleForceClose}
      />
    </>
  );
}

const styles = StyleSheet.create({
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    backgroundColor: Colors.goldSoft,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    padding: Spacing.md,
  },
  warningText: {
    flex: 1,
  },
  codeBox: {
    backgroundColor: Colors.primarySurface,
    borderWidth: 1.5,
    borderColor: Colors.primarySoft,
    borderRadius: Radius.xl,
    borderCurve: 'continuous',
    padding: Spacing.lg,
    gap: Spacing.sm,
    alignItems: 'center',
  },
  fieldRow: {
    alignItems: 'center',
    gap: 2,
  },
  codeText: {
    letterSpacing: 3,
  },
  actions: {
    gap: Spacing.xs,
  },
});
