import { useGlobalSearchParams } from 'expo-router';

import { HistoryScreen } from '@/components/history/HistoryScreen';
import { useChildSession } from '@/hooks/use-child-session';

export default function ChildHistoryScreen() {
  const { session } = useChildSession();
  const params = useGlobalSearchParams<{ familyId: string }>();
  const familyId =
    typeof params.familyId === 'string' ? params.familyId : undefined;

  return (
    <HistoryScreen
      familyId={familyId}
      role="child"
      childId={session.user.id}
    />
  );
}
