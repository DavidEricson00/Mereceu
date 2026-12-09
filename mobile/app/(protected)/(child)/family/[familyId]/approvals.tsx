import { useGlobalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import ChildPointsCard from '@/components/ChildPointsCard';
import { RewardRedemptionsScreen } from '@/components/reward-redemptions/RewardRedemptionsScreen';
import { TaskCompletionsScreen } from '@/components/task-completions/TaskCompletionsScreen';
import { AppText } from '@/components/ui';
import {
  Colors,
  Radius,
  Spacing,
  TouchTarget,
} from '@/constants/theme';
import { useChildPoints } from '@/hooks/use-child-points';
import { useChildSession } from '@/hooks/use-child-session';

type ApprovalsTab = 'tasks' | 'redemptions';

export default function ChildApprovalsScreen() {
  const { session } = useChildSession();
  const params = useGlobalSearchParams<{ familyId: string }>();
  const familyId =
    typeof params.familyId === 'string' ? params.familyId : undefined;
  const points = useChildPoints(familyId);
  const [activeTab, setActiveTab] = useState<ApprovalsTab>('tasks');

  return (
    <View style={styles.container}>
      <View style={styles.headerSection}>
        <ChildPointsCard
          points={points.points}
          familyName={points.familyName}
          isLoading={points.isLoading}
          errorMessage={points.errorMessage}
          onRetry={() => void points.retry()}
        />

        <View style={styles.tabsRow} accessibilityRole="tablist">
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'tasks' }}
            style={[styles.tab, activeTab === 'tasks' && styles.tabActive]}
            onPress={() => setActiveTab('tasks')}
          >
            <AppText
              variant="bodySemiBold"
              color={activeTab === 'tasks' ? 'onPrimary' : 'textDark'}
            >
              Atividades
            </AppText>
          </Pressable>

          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'redemptions' }}
            style={[
              styles.tab,
              activeTab === 'redemptions' && styles.tabActive,
            ]}
            onPress={() => setActiveTab('redemptions')}
          >
            <AppText
              variant="bodySemiBold"
              color={activeTab === 'redemptions' ? 'onPrimary' : 'textDark'}
            >
              Resgates
            </AppText>
          </Pressable>
        </View>
      </View>

      {activeTab === 'tasks' ? (
        <TaskCompletionsScreen
          familyId={familyId}
          role="child"
          childId={session.user.id}
          onRefreshPoints={points.refresh}
          isRefreshingPoints={points.isRefreshing}
        />
      ) : (
        <RewardRedemptionsScreen
          familyId={familyId}
          role="child"
          childId={session.user.id}
          onRefreshPoints={points.refresh}
          isRefreshingPoints={points.isRefreshing}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  headerSection: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    gap: Spacing.sm,
  },
  tabsRow: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.xxs,
    gap: Spacing.xxs,
  },
  tab: {
    flex: 1,
    minHeight: TouchTarget.min,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabActive: {
    backgroundColor: Colors.primary,
  },
});
