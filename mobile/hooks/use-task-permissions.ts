import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import { AUTH_ROLES } from '@/constants/auth';
import { useAuth } from '@/context/AuthContext';
import { ApiError } from '@/errors/ApiError';
import { getMe } from '@/services/authService';

interface PermissionState {
  sessionKey: string;
  canManage: boolean;
  isLoading: boolean;
  errorMessage: string | null;
}

export function useTaskPermissions() {
  const { session } = useAuth();

  const sessionKey = session
    ? `${session.role}:${session.user.id}`
    : '';

  const [state, setState] =
    useState<PermissionState | null>(null);

  const requestIdRef = useRef(0);

  const currentState =
    state !== null &&
    state.sessionKey === sessionKey
      ? state
      : null;

  const loadPermissions = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    setState({
      sessionKey,
      canManage: false,
      isLoading: true,
      errorMessage: null,
    });

    if (!sessionKey) {
      setState({
        sessionKey,
        canManage: false,
        isLoading: false,
        errorMessage: 'Sessão indisponível.',
      });

      return;
    }

    try {
      const me = await getMe();

      if (requestId !== requestIdRef.current) {
        return;
      }

      const confirmedKey =
        `${me.role}:${me.user.id}`;

      setState({
        sessionKey,
        canManage:
          confirmedKey === sessionKey &&
          me.role === AUTH_ROLES.RESPONSIBLE,
        isLoading: false,
        errorMessage:
          confirmedKey !== sessionKey
            ? 'Não foi possível confirmar o perfil autenticado.'
            : null,
      });
    } catch (error) {
      if (requestId !== requestIdRef.current) {
        return;
      }

      setState({
        sessionKey,
        canManage: false,
        isLoading: false,
        errorMessage:
          ApiError.from(error).displayMessage,
      });
    }
  }, [sessionKey]);

  useEffect(() => {
    void loadPermissions();

    return () => {
      requestIdRef.current += 1;
    };
  }, [loadPermissions]);

  return {
    canManage: currentState?.canManage ?? false,
    isLoading: currentState?.isLoading ?? true,
    errorMessage:
      currentState?.errorMessage ?? null,
    retry: loadPermissions,
  };
}