
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';

import {
  ActivityIndicator,
  Image,
  StyleSheet,
  View,
} from 'react-native';

import { Colors } from '@/constants/colors';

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
    if (attemptedRef.current) {
      setFailed(true);
      return;
    }

    if (!onRefreshUrl) {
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
        <ActivityIndicator color={Colors.primary} />
      ) : uri && !failed ? (
        <Image
          source={{ uri }}
          style={styles.image}
          resizeMode={resizeMode}
          onError={() => void handleError()}
        />
      ) : (
        <Ionicons
          name="image-outline"
          size={36}
          color={Colors.textGray}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: 12,
    backgroundColor: '#E8EDF8',
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
});
