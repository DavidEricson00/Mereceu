import { useGlobalSearchParams } from 'expo-router';

import {
  RewardsScreen,
} from '@/components/rewards/RewardsScreen';

import {
  useChildSession,
} from '@/hooks/use-child-session';

import {
  useChildPoints,
} from '@/hooks/use-child-points';

export default function ChildStoreScreen() {
  useChildSession();

  const params =
    useGlobalSearchParams<{
      familyId: string;
    }>();

  const familyId =
    typeof params.familyId === 'string'
      ? params.familyId
      : undefined;

  const points =
    useChildPoints(familyId);

  return (
    <RewardsScreen
      familyId={familyId}
      allowManagement={false}
      childPoints={points}
    />
  );
}

import { useGlobalSearchParams } from 'expo-router';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
} from 'react-native';

import ChildPointsCard from '@/components/ChildPointsCard';
import { Colors } from '@/constants/colors';
import { useChildPoints } from '@/hooks/use-child-points';

export default function ChildStoreScreen() {
  const { familyId } = useGlobalSearchParams<{
    familyId: string;
  }>();

  const {
    points,
    familyName,
    isLoading,
    isRefreshing,
    errorMessage,
    refresh,
    retry,
  } = useChildPoints(familyId);

  return (
    <ScrollView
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
      <Text style={styles.title}>Loja</Text>

      <ChildPointsCard
        points={points}
        familyName={familyName}
        isLoading={isLoading}
        errorMessage={errorMessage}
        onRetry={retry}
      />

      <Text style={styles.emptyText}>
        Nenhuma recompensa disponível no momento.
      </Text>
    </ScrollView>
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
  },
  title: {
    color: Colors.textDark,
    fontSize: 26,
    fontWeight: '700',
    marginBottom: 24,
  },
  emptyText: {
    color: Colors.textGray,
    fontSize: 15,
    marginTop: 16,
  },
});
