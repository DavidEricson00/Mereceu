
import { apiClient } from '@/api/client';
import type { ApiSuccessBody } from '@/api/types';
import { parseResponse, validateInput } from '@/api/validate';
import { ERROR_CODES } from '@/constants/error-codes';
import { ApiError } from '@/errors/ApiError';
import { responsibleSchema, type Responsible } from '@/schemas/responsible.schema';
import {
  updateResponsibleSchema,
  type UpdateResponsibleInput,
} from '@/schemas/user/update-responsible.schema';
import {
  updateResponsiblePasswordSchema,
  type UpdateResponsiblePasswordInput,
} from '@/schemas/user/update-responsible-password.schema';
import type { UploadImage } from '@/types/upload';
import { buildImageMultipartPayload } from '@/utils/formData';

const ENDPOINTS = {
  ME: '/responsible/me',
  PASSWORD: '/responsible/me/password',
} as const;

export async function updateResponsible(
  input: UpdateResponsibleInput,
  photo?: UploadImage,
): Promise<Responsible> {
  const fields = validateInput(updateResponsibleSchema, input);
  const hasChanges = Object.values(fields).some((value) => value !== undefined);

  if (!hasChanges && !photo) {
    throw new ApiError(
      ERROR_CODES.VALIDATION_ERROR,
      'Informe pelo menos um campo ou uma foto para atualizar.',
      0,
      null,
    );
  }

  const payload = buildImageMultipartPayload({ ...fields }, 'photo', photo, 'foto');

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
