import { useAuth } from '@/context/AuthContext';
import { AUTH_ROLES } from '@/constants/auth';

export function useResponsibleSession() {
  const { session, ...rest } = useAuth();

  if (!session || session.role !== AUTH_ROLES.RESPONSIBLE) {
    throw new Error(
      'useResponsibleSession usado fora de uma rota protegida de responsible.',
    );
  }

  return { session, ...rest };
}
