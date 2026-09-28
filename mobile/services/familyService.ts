import { apiClient } from '@/api/client';
import type { ApiSuccessBody } from '@/api/types';
import { parseResponse, validateInput } from '@/api/validate';
import {
  createFamilySchema,
  type CreateFamilyInput,
} from '@/schemas/family/create-family.schema';
import {
  familyCreatedResponseSchema,
  familySummaryAdminSchema,
  familySummarySchema,
  type FamilyCreatedResponse,
  type FamilySummary,
  type FamilySummaryAdmin,
} from '@/schemas/family/family-response.schema';
import {
  joinFamilySchema,
  type JoinFamilyInput,
} from '@/schemas/family/join-family.schema';

const ENDPOINTS = {
  FAMILIES: '/family',
  JOIN: '/family/join',
} as const;

export async function getFamilies(): Promise<(FamilySummary | FamilySummaryAdmin)[]> {
  const { data } = await apiClient.get<ApiSuccessBody<unknown>>(
    ENDPOINTS.FAMILIES,
  );

  const familyListSchema = familySummaryAdminSchema
    .or(familySummarySchema)
    .array();

  return parseResponse(familyListSchema, data.data);
}

export async function createFamily(
  input: CreateFamilyInput,
): Promise<FamilyCreatedResponse> {
  const payload = validateInput(createFamilySchema, input);

  const { data } = await apiClient.post<ApiSuccessBody<unknown>>(
    ENDPOINTS.FAMILIES,
    payload,
  );

  return parseResponse(familyCreatedResponseSchema, data.data);
}

export async function joinFamily(
  input: JoinFamilyInput,
): Promise<FamilySummary> {
  const payload = validateInput(joinFamilySchema, input);

  const { data } = await apiClient.post<ApiSuccessBody<unknown>>(
    ENDPOINTS.JOIN,
    payload,
  );

  return parseResponse(familySummarySchema, data.data);
}