import { apiClient } from '@/api/client';
import type { ApiSuccessBody } from '@/api/types';
import { parseResponse, validateInput } from '@/api/validate';

import {
  rewardRedemptionQuerySchema,
  type RewardRedemptionQuery,
} from '@/schemas/reward-redemption/reward-redemption-query.schema';

import {
  rewardRedemptionResponseSchema,
  rewardRedemptionListResponseSchema,
  type RewardRedemptionResponse,
} from '@/schemas/reward-redemption/reward-redemption-response.schema';

function redemptionsEndpoint(familyId: string): string {
  return `/family/${familyId}/reward-redemptions`;
}

function redemptionEndpoint(
  familyId: string,
  redemptionId: string,
): string {
  return `${redemptionsEndpoint(familyId)}/${redemptionId}`;
}

export async function getRewardRedemptions(
  familyId: string,
  filters: RewardRedemptionQuery = {},
): Promise<RewardRedemptionResponse[]> {
  const params = validateInput(
    rewardRedemptionQuerySchema,
    filters,
  );

  const { data } = await apiClient.get<
    ApiSuccessBody<unknown>
  >(
    redemptionsEndpoint(familyId),
    { params },
  );

  return parseResponse(
    rewardRedemptionListResponseSchema,
    data.data,
  );
}

export async function requestRewardRedemption(
  familyId: string,
  rewardId: string,
): Promise<RewardRedemptionResponse> {
  const { data } = await apiClient.post<
    ApiSuccessBody<unknown>
  >(
    `/family/${familyId}/rewards/${rewardId}/redemptions`,
  );

  return parseResponse(
    rewardRedemptionResponseSchema,
    data.data,
  );
}

export async function approveRewardRedemption(
  familyId: string,
  redemptionId: string,
): Promise<RewardRedemptionResponse> {
  const { data } = await apiClient.post<
    ApiSuccessBody<unknown>
  >(
    `${redemptionEndpoint(familyId, redemptionId)}/approve`,
  );

  return parseResponse(
    rewardRedemptionResponseSchema,
    data.data,
  );
}

export async function rejectRewardRedemption(
  familyId: string,
  redemptionId: string,
): Promise<RewardRedemptionResponse> {
  const { data } = await apiClient.post<
    ApiSuccessBody<unknown>
  >(
    `${redemptionEndpoint(familyId, redemptionId)}/reject`,
  );

  return parseResponse(
    rewardRedemptionResponseSchema,
    data.data,
  );
}

export async function refreshRedemptionChildPhoto(
  familyId: string,
  redemptionId: string,
  childId: string,
): Promise<string | null> {
  const redemptions = await getRewardRedemptions(
    familyId,
    { childId },
  );

  const redemption = redemptions.find(
    (item) => item.id === redemptionId,
  );

  return redemption?.child.photoUrl ?? null;
}