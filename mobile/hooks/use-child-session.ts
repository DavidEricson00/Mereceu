import { useAuth } from '@/context/AuthContext';
import { AUTH_ROLES } from '@/constants/auth';

export function useChildSession() {
  const { session, ...rest } = useAuth();

  if (!session || session.role !== AUTH_ROLES.CHILD) {
    throw new Error('useChildSession usado fora de uma rota protegida de child.');
  }

  return { session, ...rest };
}
