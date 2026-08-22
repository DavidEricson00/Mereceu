import { apiClient } from '@/api/client';
import { parseResponse, validateInput } from '@/api/validate';
import type { ApiSuccessBody } from '@/api/types';
import { createChildSchema, type CreateChildInput } from '@/schemas/family/create-child.schema';
import { childCreatedResponseSchema, type ChildCreatedResponse } from '@/schemas/child.schema';

const ENDPOINTS = {
  CREATE_CHILD: '/auth/child/register',
} as const;

export async function createChild(input: CreateChildInput): Promise<ChildCreatedResponse> {
  const payload = validateInput(createChildSchema, input);
  const { data } = await apiClient.post<ApiSuccessBody<unknown>>(ENDPOINTS.CREATE_CHILD, payload);
  return parseResponse(childCreatedResponseSchema, data.data);
}
