import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useGlobalSearchParams } from 'expo-router';

import ChildPointsCard from '@/components/ChildPointsCard';
import { RewardRedemptionsScreen } from '@/components/reward-redemptions/RewardRedemptionsScreen';
import { TaskCompletionsScreen } from '@/components/task-completions/TaskCompletionsScreen';
import { Colors } from '@/constants/colors';
import { useChildPoints } from '@/hooks/use-child-points';
import { useChildSession } from '@/hooks/use-child-session';

type ApprovalsTab = 'tasks' | 'redemptions';

export default function ChildApprovalsScreen() {
  const { session } = useChildSession();
  const params = useGlobalSearchParams<{ familyId: string }>();
  const familyId = typeof params.familyId === 'string' ? params.familyId : undefined;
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
            <Text style={[styles.tabText, activeTab === 'tasks' && styles.tabTextActive]}>
              Atividades
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'redemptions' }}
            style={[styles.tab, activeTab === 'redemptions' && styles.tabActive]}
            onPress={() => setActiveTab('redemptions')}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === 'redemptions' && styles.tabTextActive,
              ]}
            >
              Resgates
            </Text>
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
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 12,
  },
  tabsRow: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 4,
    gap: 4,
  },
  tab: {
    flex: 1,
    minHeight: 44,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabActive: {
    backgroundColor: Colors.primary,
  },
  tabText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textDark,
  },
  tabTextActive: {
    color: '#FFFFFF',
  },
});
