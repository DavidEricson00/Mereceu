
import { useGlobalSearchParams } from 'expo-router';
import {
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import ChildPointsCard from '@/components/ChildPointsCard';
import ScreenScrollView from '@/components/Screen';
import { Colors } from '@/constants/colors';
import { useChildPoints } from '@/hooks/use-child-points';

export default function ChildFamilyHomeScreen() {
  const { familyId } = useGlobalSearchParams<{
    familyId: string;
  }>();

  const {
    family,
    familyName,
    points,
    isLoading,
    isRefreshing,
    errorMessage,
    refresh,
    retry,
  } = useChildPoints(familyId);

  return (
    <ScreenScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={refresh}
          colors={[Colors.primary]}
          tintColor={Colors.primary}
        />
      }
    >
      <ChildPointsCard
        points={points}
        familyName={familyName}
        isLoading={isLoading}
        errorMessage={errorMessage}
        onRetry={retry}
      />

      {family && !errorMessage && (
        <>
          <Text style={styles.sectionTitle}>
            Resumo
          </Text>

          <View style={styles.card}>
            <Text style={styles.cardValue}>
              {family.responsibles.length}
            </Text>
            <Text style={styles.cardLabel}>
              Responsáveis
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardValue}>
              {family.children.length}
            </Text>
            <Text style={styles.cardLabel}>
              Crianças
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardValue}>
              {family.tasks.length}
            </Text>
            <Text style={styles.cardLabel}>
              Tarefas
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardValue}>
              {family.rewards.length}
            </Text>
            <Text style={styles.cardLabel}>
              Recompensas
            </Text>
          </View>
        </>
      )}
    </ScreenScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  container: {
    flexGrow: 1,
    padding: 24,
    paddingBottom: 40,
  },
  sectionTitle: {
    color: Colors.textDark,
    fontSize: 18,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 12,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 18,
    marginBottom: 12,
  },
  cardValue: {
    color: Colors.primary,
    fontSize: 24,
    fontWeight: '700',
  },
  cardLabel: {
    color: Colors.textGray,
    fontSize: 14,
    marginTop: 4,
  },
});
