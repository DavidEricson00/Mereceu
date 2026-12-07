import { useGlobalSearchParams } from 'expo-router';

import {
  RewardRedemptionsScreen,
} from '@/components/reward-redemptions/RewardRedemptionsScreen';

import {
  useResponsibleSession,
} from '@/hooks/use-responsible-session';

export default function ReviewScreen() {
  useResponsibleSession();

  const params =
    useGlobalSearchParams<{
      familyId: string;
    }>();

  const familyId =
    typeof params.familyId === 'string'
      ? params.familyId
      : undefined;

  return (
    <RewardRedemptionsScreen
      familyId={familyId}
      role="responsible"
    />
  );
}