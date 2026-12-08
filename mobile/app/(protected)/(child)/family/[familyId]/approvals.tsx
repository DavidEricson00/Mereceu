import { useGlobalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import {
  TaskCompletionsScreen,
} from '@/components/task-completions/TaskCompletionsScreen';

import ChildPointsCard from '@/components/ChildPointsCard';

import {
  useChildSession,
} from '@/hooks/use-child-session';

import {
  useChildPoints,
} from '@/hooks/use-child-points';

import { Colors } from '@/constants/colors';

export default function ChildApprovalsScreen() {
  const { familyId } =
    useGlobalSearchParams<{
      familyId: string;
    }>();

  const { session } = useChildSession();

  const points = useChildPoints(familyId);

  return (
    <View style={styles.container}>
      <View style={styles.points}>
        <ChildPointsCard
          points={points.points}
          familyName={points.familyName ?? undefined}
          isLoading={points.isLoading}
          errorMessage={points.errorMessage}
          onRetry={() => void points.retry()}
        />
      </View>

      <TaskCompletionsScreen
        familyId={familyId}
        role="child"
        childId={session.user.id}
        onRefreshPoints={points.refresh}
        isRefreshingPoints={points.isRefreshing}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },

  points: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
});