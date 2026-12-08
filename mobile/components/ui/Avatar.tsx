import { useEffect, useState } from 'react';
import {
  Image,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Colors, Radius } from '@/constants/theme';

export interface AvatarProps {
  name: string;
  uri?: string | null;
  size?: number;
  onRefreshUrl?: () => Promise<string | null>;
  style?: StyleProp<ViewStyle>;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) {
    return '?';
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

export function Avatar({
  name,
  uri,
  size = 44,
  onRefreshUrl,
  style,
}: AvatarProps) {
  const [resolvedUri, setResolvedUri] = useState<string | null>(uri ?? null);
  const [failed, setFailed] = useState(false);
  const [retried, setRetried] = useState(false);

  useEffect(() => {
    setResolvedUri(uri ?? null);
    setFailed(false);
    setRetried(false);
  }, [uri]);

  async function handleError() {
    if (!retried && onRefreshUrl) {
      setRetried(true);

      try {
        const nextUrl = await onRefreshUrl();

        if (nextUrl) {
          setResolvedUri(nextUrl);
          return;
        }
      } catch {
        // Fallback para iniciais
      }
    }

    setFailed(true);
  }

  const fontSize = Math.max(14, Math.round(size * 0.38));

  if (resolvedUri && !failed) {
    return (
      <View
        accessibilityLabel={`Foto de ${name}`}
        style={[
          styles.imageWrapper,
          { width: size, height: size, borderRadius: Radius.full },
          style,
        ]}
      >
        <Image
          source={{ uri: resolvedUri }}
          onError={() => void handleError()}
          style={styles.image}
          resizeMode="cover"
        />
      </View>
    );
  }

  return (
    <View
      accessibilityLabel={`Avatar de ${name}`}
      style={[
        styles.fallback,
        { width: size, height: size, borderRadius: Radius.full },
        style,
      ]}
    >
      <AppText
        variant="subtitle"
        color="primary"
        style={{ fontSize, lineHeight: fontSize + 4 }}
      >
        {getInitials(name)}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  imageWrapper: {
    overflow: 'hidden',
    backgroundColor: Colors.primarySoft,
    borderWidth: 1.5,
    borderColor: Colors.primarySoft,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  fallback: {
    backgroundColor: Colors.primarySoft,
    borderWidth: 1.5,
    borderColor: Colors.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
