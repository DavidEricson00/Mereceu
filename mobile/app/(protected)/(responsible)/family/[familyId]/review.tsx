import { useGlobalSearchParams } from 'expo-router';

import {
  RewardRedemptionsScreen,
} from '@/components/reward-redemptions/RewardRedemptionsScreen';
  TaskCompletionsScreen,
} from '@/components/task-completions/TaskCompletionsScreen';

import {
  useResponsibleSession,
} from '@/hooks/use-responsible-session';

export default function ReviewScreen() {
  useResponsibleSession();

  const params =
  const { familyId } =
    useGlobalSearchParams<{
      familyId: string;
    }>();

  const familyId =
    typeof params.familyId === 'string'
      ? params.familyId
      : undefined;

  return (
    <RewardRedemptionsScreen
  useResponsibleSession();

  return (
    <TaskCompletionsScreen
      familyId={familyId}
      role="responsible"
    />
  );
}