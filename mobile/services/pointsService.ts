import { apiClient } from '@/api/client';
import type { ApiSuccessBody } from '@/api/types';
import { parseResponse } from '@/api/validate';
import { getMe } from '@/services/authService';

import {
  childPointsResponseSchema,
  type ChildPointsResponse,
} from '@/schemas/family/points-response.schema';

import type {
  FamilyDetailsResponse,
} from '@/schemas/family/family-management.schema';

import { getFamilyById } from '@/services/familyService';

export interface ChildPoints {
  familyId: string;
  familyName: string;
  childId: string;
  points: number;
  family: FamilyDetailsResponse;
}

export async function getChildPointsBalance(
  familyId: string,
  childId: string,
): Promise<ChildPointsResponse> {
  const { data } =
    await apiClient.get<ApiSuccessBody<unknown>>(
      `/family/${familyId}/children/${childId}/points`,
    );

  return parseResponse(
    childPointsResponseSchema,
    data.data,
  );
}

export async function getChildPoints(
  familyId: string,
  childId: string,
): Promise<ChildPoints | null> {
  const me = await getMe();

  if (me.role !== 'CHILD' || me.user.id !== childId) {
    throw new Error(
      'Você não tem permissão para consultar este saldo.',
    );
  }
  const [family, balance] = await Promise.all([
    getFamilyById(familyId),
    getChildPointsBalance(familyId, childId),
  ]);

  const membership = family.children.find(
    (member) => member.childId === childId,
  );

  if (!membership) {
    return null;
  }

  return {
    familyId: balance.familyId,
    familyName: family.name,
    childId: balance.childId,
    points: balance.points,
    family: {
      ...family,
      children: family.children.map((member) =>
        member.childId === childId
          ? {
              ...member,
              points: balance.points,
            }
          : member,
      ),
    },
  };
}