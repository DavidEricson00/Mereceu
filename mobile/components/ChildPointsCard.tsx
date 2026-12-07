
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { Colors } from '@/constants/colors';

interface ChildPointsCardProps {
  points: number | null;
  familyName?: string | null;
  isLoading: boolean;
  errorMessage?: string | null;
  onRetry: () => void;
}

export default function ChildPointsCard({
  points,
  familyName,
  isLoading,
  errorMessage,
  onRetry,
}: ChildPointsCardProps) {
  return (
    <View style={styles.card}>
      {familyName ? (
        <Text style={styles.familyName}>{familyName}</Text>
      ) : null}

      <Text style={styles.label}>Saldo disponível</Text>

      {isLoading ? (
        <ActivityIndicator
          size="small"
          color={Colors.primary}
          style={styles.loading}
        />
      ) : errorMessage || points === null ? (
        <>
          <Text style={styles.errorText}>
            {errorMessage ?? 'Saldo indisponível.'}
          </Text>

          <TouchableOpacity
            style={styles.retryButton}
            onPress={onRetry}
            accessibilityRole="button"
          >
            <Text style={styles.retryText}>
              Tentar novamente
            </Text>
          </TouchableOpacity>
        </>
      ) : (
        <>
          <Text style={styles.points}>{points}</Text>
          <Text style={styles.pointsLabel}>pontos</Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
    marginBottom: 16,
  },
  familyName: {
    color: Colors.textDark,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
  },
  label: {
    color: Colors.textGray,
    fontSize: 14,
  },
  points: {
    color: Colors.primary,
    fontSize: 32,
    fontWeight: '700',
    marginTop: 6,
  },
  pointsLabel: {
    color: Colors.textGray,
    fontSize: 14,
  },
  loading: {
    marginVertical: 16,
  },
  errorText: {
    color: Colors.textDark,
    fontSize: 14,
    textAlign: 'center',
    marginTop: 12,
  },
  retryButton: {
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginTop: 12,
  },
  retryText: {
    color: Colors.primary,
    fontSize: 14,
    fontWeight: '600',
  },
});
