import { useGlobalSearchParams } from 'expo-router';

import {
  TaskCompletionsScreen,
} from '@/components/task-completions/TaskCompletionsScreen';

import {
  useResponsibleSession,
} from '@/hooks/use-responsible-session';

export default function ReviewScreen() {
  const { familyId } =
    useGlobalSearchParams<{
      familyId: string;
    }>();

  useResponsibleSession();

  return (
    <TaskCompletionsScreen
      familyId={familyId}
      role="responsible"
    />
  );
}