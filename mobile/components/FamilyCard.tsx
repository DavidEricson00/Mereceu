import { StyleSheet, Text, View } from 'react-native';

import { Colors } from '@/constants/colors';
import type {
  FamilySummary,
  FamilySummaryAdmin,
} from '@/schemas/family/family-response.schema';

interface FamilyCardProps {
  family: FamilySummary | FamilySummaryAdmin;
}

export function FamilyCard({ family }: FamilyCardProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.name}>{family.name}</Text>
      <Text style={styles.description}>Família vinculada</Text>

      {'inviteCode' in family && (
        <View style={styles.inviteContainer}>
          <Text style={styles.inviteLabel}>Código de convite</Text>
          <Text style={styles.inviteCode}>{family.inviteCode}</Text>
        </View>
      )}
    </View>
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
  inviteContainer: {
  marginTop: 14,
  paddingTop: 12,
  borderTopWidth: 1,
  borderTopColor: Colors.border,
  },
  inviteLabel: {
    color: Colors.textGray,
    fontSize: 12,
    marginBottom: 4,
  },
  inviteCode: {
    color: Colors.primary,
    fontSize: 17,
    fontWeight: '700',
  },
});