
import { useGlobalSearchParams } from 'expo-router';

import { TasksScreen } from
  '@/components/tasks/TasksScreen';

import { useChildSession } from
  '@/hooks/use-child-session';

export default function ChildTasksScreen() {
  useChildSession();

  const { familyId } =
    useGlobalSearchParams<{
      familyId: string;
    }>();

  return (
    <TasksScreen
      familyId={familyId}
      allowManagement={false}
    />
  );
}
