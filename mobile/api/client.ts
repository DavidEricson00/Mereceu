
import axios, { type AxiosError } from 'axios';

import type { ApiErrorBody } from '@/api/types';
import { ERROR_CODES } from '@/constants/error-codes';
import { ApiError } from '@/errors/ApiError';
import { tokenStorage } from '@/storage/tokenStorage';
import { env } from '@/config/env';

const API_URL = env.API_URL;

export const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 15000,
});

apiClient.interceptors.request.use(async (config) => {
  const token = await tokenStorage.getToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorBody>) => {
    if (error.response) {
      const body = error.response.data;

      if (
        error.response.status === 401 &&
        (!body?.code || body.code === ERROR_CODES.UNAUTHORIZED)
      ) {
        await tokenStorage.clearToken();
      }

      return Promise.reject(
        new ApiError(
          body?.code ?? ERROR_CODES.UNKNOWN_ERROR,
          body?.message ?? 'Ocorreu um erro inesperado.',
          error.response.status,
          body?.details ?? null,
        ),
      );
    }

    if (error.request) {
      const isTimeout = error.code === 'ECONNABORTED';

      return Promise.reject(
        new ApiError(
          isTimeout
            ? ERROR_CODES.TIMEOUT
            : ERROR_CODES.NETWORK_ERROR,
          isTimeout
            ? 'O servidor demorou muito para responder.'
            : 'Não foi possível conectar ao servidor.',
          0,
          null,
        ),
      );
    }

    return Promise.reject(
      new ApiError(
        ERROR_CODES.UNKNOWN_ERROR,
        error.message,
        0,
        null,
      ),
    );
  },
);
