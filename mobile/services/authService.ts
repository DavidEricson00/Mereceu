import { apiClient } from '@/api/client';
import { parseResponse, validateInput } from '@/api/validate';
import type { ApiSuccessBody } from '@/api/types';
import {
  loginResponsibleResponseSchema,
  registerResponsibleResponseSchema,
  type LoginResponsibleResponse,
} from '@/schemas/auth/auth-response.schema';
import { loginResponsibleSchema, type LoginResponsibleInput } from '@/schemas/auth/login.schema';
import { meResponseSchema, type MeResponse } from '@/schemas/auth/me.schema';
import {
  registerResponsibleSchema,
  type RegisterResponsibleInput,
} from '@/schemas/auth/register.schema';
import type { Responsible } from '@/schemas/responsible.schema';
import { tokenStorage } from '@/storage/tokenStorage';

const ENDPOINTS = {
  REGISTER: '/auth/responsible/register',
  LOGIN: '/auth/responsible/login',
  ME: '/auth/me',
} as const;

export async function registerResponsible(input: RegisterResponsibleInput): Promise<Responsible> {
  const payload = validateInput(registerResponsibleSchema, input);

  const { data } = await apiClient.post<ApiSuccessBody<unknown>>(ENDPOINTS.REGISTER, payload);

  return parseResponse(registerResponsibleResponseSchema, data.data);
}

export async function loginResponsible(input: LoginResponsibleInput): Promise<LoginResponsibleResponse> {
  const payload = validateInput(loginResponsibleSchema, input);

  const { data } = await apiClient.post<ApiSuccessBody<unknown>>(ENDPOINTS.LOGIN, payload);

  const result = parseResponse(loginResponsibleResponseSchema, data.data);

  await tokenStorage.setToken(result.accessToken);

  return result;
}

export async function getMe(): Promise<MeResponse> {
  const { data } = await apiClient.get<ApiSuccessBody<unknown>>(ENDPOINTS.ME);

  return parseResponse(meResponseSchema, data.data);
}

export async function logout(): Promise<void> {
  await tokenStorage.clearToken();
}
