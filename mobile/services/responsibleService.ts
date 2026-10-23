
import { apiClient } from '@/api/client';
import type { ApiSuccessBody } from '@/api/types';
import { parseResponse, validateInput } from '@/api/validate';
import { responsibleSchema, type Responsible } from '@/schemas/responsible.schema';
import {
  updateResponsibleSchema,
  type UpdateResponsibleInput,
} from '@/schemas/user/update-responsible.schema';
import {
  updateResponsiblePasswordSchema,
  type UpdateResponsiblePasswordInput,
} from '@/schemas/user/update-responsible-password.schema';

const ENDPOINTS = {
  ME: '/responsible/me',
  PASSWORD: '/responsible/me/password',
} as const;

export async function updateResponsible(
  input: UpdateResponsibleInput,
): Promise<Responsible> {
  const payload = validateInput(updateResponsibleSchema, input);

  const { data } = await apiClient.patch<ApiSuccessBody<unknown>>(
    ENDPOINTS.ME,
    payload,
  );

  return parseResponse(responsibleSchema, data.data);
}

export async function updateResponsiblePassword(
  input: UpdateResponsiblePasswordInput,
): Promise<void> {
  const payload = validateInput(updateResponsiblePasswordSchema, input);

  await apiClient.patch(ENDPOINTS.PASSWORD, payload);
}

export async function deleteResponsible(): Promise<void> {
  await apiClient.delete(ENDPOINTS.ME);
}
