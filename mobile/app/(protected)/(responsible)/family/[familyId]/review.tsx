import { useGlobalSearchParams, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { RewardRedemptionsScreen } from '@/components/reward-redemptions/RewardRedemptionsScreen';
import { TaskCompletionsScreen } from '@/components/task-completions/TaskCompletionsScreen';
import { AppText } from '@/components/ui';
import {
  Colors,
  Radius,
  Spacing,
  TouchTarget,
} from '@/constants/theme';
import { useResponsibleSession } from '@/hooks/use-responsible-session';

type ReviewTab = 'tasks' | 'redemptions';

export default function ReviewScreen() {
  useResponsibleSession();

  const params = useGlobalSearchParams<{ familyId: string }>();
  const localParams = useLocalSearchParams<{ tab?: string }>();
  const familyId =
    typeof params.familyId === 'string' ? params.familyId : undefined;
  const [activeTab, setActiveTab] = useState<ReviewTab>(
    localParams.tab === 'redemptions' ? 'redemptions' : 'tasks',
  );

  useEffect(() => {
    if (localParams.tab === 'redemptions' || localParams.tab === 'tasks') {
      setActiveTab(localParams.tab);
    }
  }, [localParams.tab]);

  return (
    <View style={styles.container}>
      <View style={styles.tabsWrapper}>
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
        <TaskCompletionsScreen familyId={familyId} role="responsible" />
      ) : (
        <RewardRedemptionsScreen familyId={familyId} role="responsible" />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  tabsWrapper: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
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
