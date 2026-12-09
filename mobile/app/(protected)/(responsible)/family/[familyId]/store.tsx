import { useGlobalSearchParams } from 'expo-router';

import { RewardsScreen } from '@/components/rewards/RewardsScreen';
import { useResponsibleSession } from '@/hooks/use-responsible-session';

export default function StoreScreen() {
  useResponsibleSession();

  const params = useGlobalSearchParams<{
    familyId: string;
  }>();

  const familyId =
    typeof params.familyId === 'string'
      ? params.familyId
      : undefined;

  return (
    <RewardsScreen
      familyId={familyId}
      allowManagement={true}
    />
  );
}