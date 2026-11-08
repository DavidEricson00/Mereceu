
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
  Image,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Colors } from '@/constants/colors';

interface FamilyMemberCardProps {
  name: string;
  photoUrl?: string | null;
  subtitle: string;
  points?: number;
}

export default function FamilyMemberCard({
  name,
  photoUrl,
  subtitle,
  points,
}: FamilyMemberCardProps) {
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [photoUrl]);

  return (
    <View style={styles.card}>
      <View style={styles.avatar}>
        {photoUrl && !imageError ? (
          <Image
            source={{ uri: photoUrl }}
            style={styles.avatarImage}
            resizeMode="cover"
            onError={() => setImageError(true)}
          />
        ) : (
          <Ionicons
            name="person"
            size={28}
            color={Colors.textGray}
          />
        )}
      </View>

      <View style={styles.info}>
        <Text
          style={styles.name}
          numberOfLines={2}
        >
          {name}
        </Text>

        <Text
          style={styles.subtitle}
          numberOfLines={1}
        >
          {subtitle}
        </Text>

        {points !== undefined && (
          <View style={styles.pointsContainer}>
            <Ionicons
              name="star"
              size={14}
              color={Colors.primary}
            />

            <Text style={styles.points}>
              {points} pontos
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },

  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },

  avatarImage: {
    width: '100%',
    height: '100%',
  },

  info: {
    flex: 1,
    justifyContent: 'center',
  },

  name: {
    color: Colors.textDark,
    fontSize: 16,
    fontWeight: '700',
  },

  subtitle: {
    color: Colors.textGray,
    fontSize: 13,
    marginTop: 3,
  },

  pointsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 7,
  },

  points: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
});
