
import { useGlobalSearchParams } from 'expo-router';

import { TasksScreen } from
  '@/components/tasks/TasksScreen';

import { useResponsibleSession } from
  '@/hooks/use-responsible-session';

export default function ResponsibleTasksScreen() {
  useResponsibleSession();

  const { familyId } =
    useGlobalSearchParams<{
      familyId: string;
    }>();

  return (
    <TasksScreen
      familyId={familyId}
      allowManagement={true}
    />
  );
}
