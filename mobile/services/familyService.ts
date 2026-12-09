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
import {
  addFamilyChildSchema,
  familyChildResponseSchema,
  familyDetailsResponseSchema,
  familyResponsibleRoleResponseSchema,
  updateFamilyRoleSchema,
  updateFamilySchema,
  type AddFamilyChildInput,
  type FamilyChildResponse,
  type FamilyDetailsResponse,
  type FamilyResponsibleRoleResponse,
  type UpdateFamilyInput,
  type UpdateFamilyRoleInput,
} from '@/schemas/family/family-management.schema';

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

export async function getFamilyById(
  familyId: string,
): Promise<FamilyDetailsResponse> {
  const { data } = await apiClient.get<ApiSuccessBody<unknown>>(
    `${ENDPOINTS.FAMILIES}/${familyId}`,
  );

  return parseResponse(familyDetailsResponseSchema, data.data);
}

export async function updateFamily(
  familyId: string,
  input: UpdateFamilyInput,
): Promise<FamilySummaryAdmin> {
  const payload = validateInput(updateFamilySchema, input);

  const { data } = await apiClient.patch<ApiSuccessBody<unknown>>(
    `${ENDPOINTS.FAMILIES}/${familyId}`,
    payload,
  );

  return parseResponse(familySummaryAdminSchema, data.data);
}

export async function deleteFamily(familyId: string): Promise<void> {
  await apiClient.delete(`${ENDPOINTS.FAMILIES}/${familyId}`);
}

export async function regenerateFamilyInviteCode(
  familyId: string,
): Promise<FamilySummaryAdmin> {
  const { data } = await apiClient.post<ApiSuccessBody<unknown>>(
    `${ENDPOINTS.FAMILIES}/${familyId}/invite-code/regenerate`,
  );

  return parseResponse(familySummaryAdminSchema, data.data);
}

export async function leaveFamily(familyId: string): Promise<void> {
  await apiClient.delete(
    `${ENDPOINTS.FAMILIES}/${familyId}/membership`,
  );
}

export async function updateFamilyResponsibleRole(
  familyId: string,
  responsibleId: string,
  input: UpdateFamilyRoleInput,
): Promise<FamilyResponsibleRoleResponse> {
  const payload = validateInput(updateFamilyRoleSchema, input);

  const { data } = await apiClient.patch<ApiSuccessBody<unknown>>(
    `${ENDPOINTS.FAMILIES}/${familyId}/responsibles/${responsibleId}/role`,
    payload,
  );

  return parseResponse(
    familyResponsibleRoleResponseSchema,
    data.data,
  );
}

export async function removeFamilyResponsible(
  familyId: string,
  responsibleId: string,
): Promise<void> {
  await apiClient.delete(
    `${ENDPOINTS.FAMILIES}/${familyId}/responsibles/${responsibleId}`,
  );
}

export async function addFamilyChild(
  familyId: string,
  input: AddFamilyChildInput,
): Promise<FamilyChildResponse> {
  const payload = validateInput(addFamilyChildSchema, input);

  const { data } = await apiClient.post<ApiSuccessBody<unknown>>(
    `${ENDPOINTS.FAMILIES}/${familyId}/children`,
    payload,
  );

  return parseResponse(familyChildResponseSchema, data.data);
}

export async function removeFamilyChild(
  familyId: string,
  childId: string,
): Promise<void> {
  await apiClient.delete(
    `${ENDPOINTS.FAMILIES}/${familyId}/children/${childId}`,
  );
}