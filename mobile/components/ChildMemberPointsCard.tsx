
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
  Image,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Colors } from '@/constants/colors';

interface ChildMemberPointsCardProps {
  name: string;
  username: string;
  photoUrl: string | null;
  points: number;
}

export default function ChildMemberPointsCard({
  name,
  username,
  photoUrl,
  points,
}: ChildMemberPointsCardProps) {
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [photoUrl]);

  return (
    <View style={styles.card}>
      {photoUrl && !imageError ? (
        <Image
          source={{ uri: photoUrl }}
          style={styles.avatar}
          onError={() => setImageError(true)}
          accessibilityLabel={`Foto de ${name}`}
        />
      ) : (
        <View style={styles.avatarFallback}>
          <Ionicons
            name="person-outline"
            size={26}
            color={Colors.primary}
          />
        </View>
      )}

      <View style={styles.memberDetails}>
        <Text style={styles.name}>{name}</Text>

        <Text style={styles.username}>
          @{username}
        </Text>
      </View>

      <View style={styles.pointsContainer}>
        <Text style={styles.pointsValue}>
          {points}
        </Text>

        <Text style={styles.pointsLabel}>
          pontos
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.background,
  },
  avatarFallback: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberDetails: {
    flex: 1,
  },
  name: {
    color: Colors.textDark,
    fontSize: 16,
    fontWeight: '600',
  },
  username: {
    color: Colors.textGray,
    fontSize: 13,
    marginTop: 4,
  },
  pointsContainer: {
    alignItems: 'center',
  },
  pointsValue: {
    color: Colors.primary,
    fontSize: 20,
    fontWeight: '700',
  },
  pointsLabel: {
    color: Colors.textGray,
    fontSize: 12,
  },
});
