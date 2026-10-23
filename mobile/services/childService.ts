
import { apiClient } from '@/api/client';
import { parseResponse, validateInput } from '@/api/validate';
import type { ApiSuccessBody } from '@/api/types';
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

const ENDPOINTS = {
  CREATE_CHILD: '/auth/child/register',
  ME: '/child/me',
  REGENERATE_LOGIN_CODE: '/child/me/login-code/regenerate',
} as const;

export async function createChild(
  input: CreateChildInput,
): Promise<ChildCreatedResponse> {
  const payload = validateInput(createChildSchema, input);

  const { data } = await apiClient.post<ApiSuccessBody<unknown>>(
    ENDPOINTS.CREATE_CHILD,
    payload,
  );

  return parseResponse(childCreatedResponseSchema, data.data);
}

export async function updateChild(
  input: UpdateChildInput,
): Promise<ChildPublic> {
  const payload = validateInput(updateChildSchema, input);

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

  const result = parseResponse(
    regenerateLoginCodeResponseSchema,
    data.data,
  );

  return {
    loginCode:
      typeof result.loginCode === 'string'
        ? result.loginCode
        : result.loginCode.loginCode,
  };
}

export async function deleteChild(): Promise<void> {
  await apiClient.delete(ENDPOINTS.ME);
}
