import { useGlobalSearchParams } from 'expo-router';

import { HistoryScreen } from '@/components/history/HistoryScreen';
import { useResponsibleSession } from '@/hooks/use-responsible-session';

export default function ResponsibleHistoryScreen() {
  useResponsibleSession();

  const params = useGlobalSearchParams<{ familyId: string }>();
  const familyId =
    typeof params.familyId === 'string' ? params.familyId : undefined;

  return <HistoryScreen familyId={familyId} role="responsible" />;
}
