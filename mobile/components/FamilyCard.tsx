import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors } from '@/constants/colors';
import type {
  FamilySummary,
  FamilySummaryAdmin,
} from '@/schemas/family/family-response.schema';

interface FamilyCardProps {
  family: FamilySummary | FamilySummaryAdmin;
  onPress?: () => void;
}

export function FamilyCard({ family, onPress }: FamilyCardProps) {
  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        pressed && onPress ? styles.cardPressed : null,
      ]}
    >
      <Text style={styles.name}>{family.name}</Text>
      <Text style={styles.description}>Família vinculada</Text>

      <View style={styles.accessContainer}>
        <Text style={styles.accessText}>Acessar família</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 16,
  },
  cardPressed: {
    opacity: 0.7,
  },
  name: {
    color: Colors.textDark,
    fontSize: 18,
    fontWeight: '600',
  },
  description: {
    color: Colors.textGray,
    fontSize: 14,
    marginTop: 4,
  },
  accessContainer: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  accessText: {
    color: Colors.primary,
    fontSize: 14,
    fontWeight: '600',
  },
});