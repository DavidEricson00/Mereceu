import type { UploadImage } from '@/types/upload';
import { appendImageToFormData } from '@/utils/formData';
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
  photo?: UploadImage,
): Promise<Responsible> {
  const hasTextChanges = Object.keys(input).length > 0;

  if (!hasTextChanges && !photo) {
    throw new Error('Informe pelo menos um campo para atualizar.');
  }

  const payload = hasTextChanges
    ? validateInput(updateResponsibleSchema, input)
    : {};

  const formData = new FormData();

  if (payload.name !== undefined) {
    formData.append('name', payload.name);
  }

  if (payload.email !== undefined) {
    formData.append('email', payload.email);
  }

  if (photo) {
    appendImageToFormData(formData, 'photo', photo);
  }

  const { data } = await apiClient.patch<ApiSuccessBody<unknown>>(
    ENDPOINTS.ME,
    formData,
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
