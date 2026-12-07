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