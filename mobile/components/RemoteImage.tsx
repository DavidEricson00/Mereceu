import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { AppText, SkeletonBox } from '@/components/ui';
import { APP_ICONS, Colors, IconSize, Radius, Spacing } from '@/constants/theme';

interface RemoteImageProps {
  imageUrl: string | null;
  height?: number;
  onRefreshUrl?: () => Promise<string | null>;
  resizeMode?: 'cover' | 'contain';
}

export function RemoteImage({
  imageUrl,
  height = 150,
  onRefreshUrl,
  resizeMode = 'cover',
}: RemoteImageProps) {
  const [uri, setUri] = useState(imageUrl);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const attemptedRef = useRef(false);
  const requestIdRef = useRef(0);

  useEffect(() => {
    requestIdRef.current += 1;
    attemptedRef.current = false;

    setUri(imageUrl);
    setFailed(false);
    setRefreshing(false);

    return () => {
      requestIdRef.current += 1;
    };
  }, [imageUrl]);

  async function handleError() {
    if (attemptedRef.current || !onRefreshUrl) {
      setFailed(true);
      return;
    }

    attemptedRef.current = true;
    const requestId = ++requestIdRef.current;
    setRefreshing(true);

    try {
      const newUrl = await onRefreshUrl();

      if (requestId !== requestIdRef.current) {
        return;
      }

      if (!newUrl || newUrl === uri) {
        setFailed(true);
        return;
      }

      setUri(newUrl);
      setFailed(false);
    } catch {
      if (requestId === requestIdRef.current) {
        setFailed(true);
      }
    } finally {
      if (requestId === requestIdRef.current) {
        setRefreshing(false);
      }
    }
  }

  return (
    <View style={[styles.container, { height }]}>
      {refreshing ? (
        <SkeletonBox width="100%" height={height} borderRadius={Radius.md} />
      ) : uri && !failed ? (
        <Image
          source={{ uri }}
          style={styles.image}
          resizeMode={resizeMode}
          onError={() => void handleError()}
        />
      ) : (
        <View style={styles.fallback}>
          <Ionicons
            name={failed ? APP_ICONS.warning : APP_ICONS.image}
            size={IconSize.lg}
            color={Colors.textGray}
          />
          {failed && height >= 80 ? (
            <AppText variant="caption" color="textGray" style={styles.fallbackText}>
              Imagem indisponível
            </AppText>
          ) : null}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    backgroundColor: Colors.primarySoft,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xxs,
    paddingHorizontal: Spacing.sm,
  },
  fallbackText: {
    textAlign: 'center',
  },
});
