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

export function useRewardPermissions() {
  const { session } = useAuth();

  const sessionKey = session
    ? `${session.role}:${session.user.id}`
    : '';

  const requestIdRef = useRef(0);

  const [state, setState] =
    useState<PermissionState>({
      sessionKey,
      canManage: false,
      isLoading: Boolean(sessionKey),
      errorMessage: null,
    });

  const loadPermissions = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    if (!sessionKey) {
      setState({
        sessionKey,
        canManage: false,
        isLoading: false,
        errorMessage: 'Sessão não identificada.',
      });

      return;
    }

    setState({
      sessionKey,
      canManage: false,
      isLoading: true,
      errorMessage: null,
    });

    try {
      const me = await getMe();

      if (requestId !== requestIdRef.current) {
        return;
      }

      const confirmedSessionKey =
        `${me.role}:${me.user.id}`;

      if (confirmedSessionKey !== sessionKey) {
        setState({
          sessionKey,
          canManage: false,
          isLoading: false,
          errorMessage:
            'Não foi possível confirmar as permissões da sessão.',
        });

        return;
      }

      setState({
        sessionKey,
        canManage:
          me.role === AUTH_ROLES.RESPONSIBLE,
        isLoading: false,
        errorMessage: null,
      });
    } catch (error) {
      if (requestId !== requestIdRef.current) {
        return;
      }

      const apiError = ApiError.from(error);

      setState({
        sessionKey,
        canManage: false,
        isLoading: false,
        errorMessage: apiError.displayMessage,
      });
    }
  }, [sessionKey]);

  useEffect(() => {
    void loadPermissions();

    return () => {
      requestIdRef.current += 1;
    };
  }, [loadPermissions]);

  const sameSession =
    state.sessionKey === sessionKey;

  return {
    canManage: sameSession
      ? state.canManage
      : false,

    isLoading: sameSession
      ? state.isLoading
      : Boolean(sessionKey),

    errorMessage: sameSession
      ? state.errorMessage
      : null,

    retry: loadPermissions,
  };
}