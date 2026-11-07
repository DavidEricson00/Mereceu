import { apiClient } from '@/api/client';
import { parseResponse, validateInput } from '@/api/validate';
import type { ApiSuccessBody } from '@/api/types';
import type { UploadImage } from '@/types/upload';
import { appendImageToFormData } from '@/utils/formData';
import {
  loginResponsibleResponseSchema,
  registerResponsibleResponseSchema,
  loginChildResponseSchema,
  type LoginResponsibleResponse,
  type LoginChildResponse,
} from '@/schemas/auth/auth-response.schema';
import { loginResponsibleSchema, type LoginResponsibleInput } from '@/schemas/auth/login-responsible.schema';
import { loginChildSchema, type LoginChildInput } from '@/schemas/auth/login-child.schema';
import { meResponseSchema, type MeResponse } from '@/schemas/auth/me.schema';
import {
  registerResponsibleSchema,
  type RegisterResponsibleInput,
} from '@/schemas/auth/register-responsible.schema';
import type { Responsible } from '@/schemas/responsible.schema';
import { tokenStorage } from '@/storage/tokenStorage';

const ENDPOINTS = {
  REGISTER_RESPONSIBLE: '/auth/responsible/register',
  LOGIN_RESPONSIBLE: '/auth/responsible/login',
  LOGIN_CHILD: '/auth/child/login',
  ME: '/auth/me',
} as const;

export async function registerResponsible(
  input: RegisterResponsibleInput,
  photo?: UploadImage,
): Promise<Responsible> {
  const payload = validateInput(registerResponsibleSchema, input);

  const formData = new FormData();

  formData.append('name', payload.name);
  formData.append('email', payload.email);
  formData.append('password', payload.password);

  if (photo) {
    appendImageToFormData(formData, 'photo', photo);
  }

  const { data } = await apiClient.post<ApiSuccessBody<unknown>>(
    ENDPOINTS.REGISTER_RESPONSIBLE,
    formData,
  );

  return parseResponse(registerResponsibleResponseSchema, data.data);
}

export async function loginResponsible(input: LoginResponsibleInput): Promise<LoginResponsibleResponse> {
  const payload = validateInput(loginResponsibleSchema, input);
  const { data } = await apiClient.post<ApiSuccessBody<unknown>>(ENDPOINTS.LOGIN_RESPONSIBLE, payload);
  const result = parseResponse(loginResponsibleResponseSchema, data.data);
  await tokenStorage.setToken(result.accessToken);
  return result;
}

export async function loginChild(input: LoginChildInput): Promise<LoginChildResponse> {
  const payload = validateInput(loginChildSchema, input);
  const { data } = await apiClient.post<ApiSuccessBody<unknown>>(ENDPOINTS.LOGIN_CHILD, payload);
  const result = parseResponse(loginChildResponseSchema, data.data);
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
