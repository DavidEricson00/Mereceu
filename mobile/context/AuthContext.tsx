import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { AUTH_ROLES } from '@/constants/auth';
import { ApiError } from '@/errors/ApiError';
import type { LoginResponsibleInput } from '@/schemas/auth/login-responsible.schema';
import type { LoginChildInput } from '@/schemas/auth/login-child.schema';
import type { MeResponse } from '@/schemas/auth/me.schema';
import type { RegisterResponsibleInput } from '@/schemas/auth/register-responsible.schema';
import * as authService from '@/services/authService';
import { tokenStorage } from '@/storage/tokenStorage';
import type { UploadImage } from '@/types/upload';

type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

interface AuthContextValue {
  status: AuthStatus;
  session: MeResponse | null;
  signInResponsible: (input: LoginResponsibleInput) => Promise<void>;
  registerResponsibleAccount: (
    input: RegisterResponsibleInput,
    photo?: UploadImage,
  ) => Promise<void>;
  signInChild: (input: LoginChildInput) => Promise<void>;
  refreshSession: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [session, setSession] = useState<MeResponse | null>(null);

  useEffect(() => {
    let mounted = true;

    async function bootstrap() {
      const token = await tokenStorage.getToken();

      if (!token) {
        if (mounted) setStatus('unauthenticated');
        return;
      }

      try {
        const me = await authService.getMe();
        if (mounted) {
          setSession(me);
          setStatus('authenticated');
        }
      } catch {
        await tokenStorage.clearToken();
        if (mounted) {
          setSession(null);
          setStatus('unauthenticated');
        }
      }
    }

    bootstrap();
    return () => {
      mounted = false;
    };
  }, []);

  async function signInResponsible(input: LoginResponsibleInput) {
    const result = await authService.loginResponsible(input);
    setSession({ role: AUTH_ROLES.RESPONSIBLE, user: result.user });
    setStatus('authenticated');
  }

  async function registerResponsibleAccount(
    input: RegisterResponsibleInput,
    photo?: UploadImage,
  ) {
    await authService.registerResponsible(input, photo);
  }

  async function signInChild(input: LoginChildInput) {
    const result = await authService.loginChild(input);
    setSession({ role: AUTH_ROLES.CHILD, user: result.user });
    setStatus('authenticated');
  }

  async function refreshSession() {
    const me = await authService.getMe();
    setSession(me);
  }

  async function signOut() {
    await authService.logout();
    setSession(null);
    setStatus('unauthenticated');
  }

  return (
    <AuthContext.Provider
      value={{
        status,
        session,
        signInResponsible,
        registerResponsibleAccount,
        signInChild,
        refreshSession,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser usado dentro de um AuthProvider.');
  }
  return context;
}

export { ApiError };
