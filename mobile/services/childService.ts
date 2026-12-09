
import { apiClient } from '@/api/client';
import { parseResponse, validateInput } from '@/api/validate';
import type { ApiSuccessBody } from '@/api/types';
import { ERROR_CODES } from '@/constants/error-codes';
import { ApiError } from '@/errors/ApiError';
import {
  createChildSchema,
  type CreateChildInput,
} from '@/schemas/family/create-child.schema';
import {
  childCreatedResponseSchema,
  childPublicSchema,
  type ChildCreatedResponse,
  type ChildPublic,
} from '@/schemas/child.schema';
import {
  updateChildSchema,
  type UpdateChildInput,
} from '@/schemas/user/update-child.schema';
import {
  regenerateLoginCodeResponseSchema,
  type RegenerateLoginCodeResponse,
} from '@/schemas/user/regenerate-login-code.schema';
import type { UploadImage } from '@/types/upload';
import { buildImageMultipartPayload } from '@/utils/formData';

const ENDPOINTS = {
  CREATE_CHILD: '/auth/child/register',
  ME: '/child/me',
  REGENERATE_LOGIN_CODE: '/child/me/login-code/regenerate',
} as const;

export async function createChild(
  input: CreateChildInput,
  photo?: UploadImage,
): Promise<ChildCreatedResponse> {
  const fields = validateInput(createChildSchema, input);
  const payload = buildImageMultipartPayload({ ...fields }, 'photo', photo, 'foto');

  const { data } = await apiClient.post<ApiSuccessBody<unknown>>(
    ENDPOINTS.CREATE_CHILD,
    payload,
  );

  return parseResponse(childCreatedResponseSchema, data.data);
}

export async function updateChild(
  input: UpdateChildInput,
  photo?: UploadImage,
): Promise<ChildPublic> {
  const fields = validateInput(updateChildSchema, input);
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

  return parseResponse(childPublicSchema, data.data);
}

export async function regenerateChildLoginCode(): Promise<RegenerateLoginCodeResponse> {
  const { data } = await apiClient.post<ApiSuccessBody<unknown>>(
    ENDPOINTS.REGENERATE_LOGIN_CODE,
  );

  return parseResponse(regenerateLoginCodeResponseSchema, data.data);
}

export async function deleteChild(): Promise<void> {
  await apiClient.delete(ENDPOINTS.ME);
}
