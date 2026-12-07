import { apiClient } from '@/api/client';
import type { ApiSuccessBody } from '@/api/types';
import { parseResponse, validateInput } from '@/api/validate';

import { ERROR_CODES } from '@/constants/error-codes';
import { ApiError } from '@/errors/ApiError';

import {
  createRewardSchema,
  type CreateRewardInput,
} from '@/schemas/reward/create-reward.schema';

import {
  updateRewardSchema,
  type UpdateRewardInput,
} from '@/schemas/reward/update-reward.schema';

import {
  rewardResponseSchema,
  type RewardResponse,
  type RewardSummary,
} from '@/schemas/reward/reward-response.schema';

import { getFamilyById } from '@/services/familyService';

import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_SIZE,
  type UploadImage,
} from '@/types/upload';

import {
  appendFormFields,
  appendImageToFormData,
} from '@/utils/formData';

function rewardsEndpoint(familyId: string): string {
  return `/family/${familyId}/rewards`;
}

function rewardEndpoint(
  familyId: string,
  rewardId: string,
): string {
  return `${rewardsEndpoint(familyId)}/${rewardId}`;
}

function invalidInput(message: string): ApiError {
  return new ApiError(
    ERROR_CODES.VALIDATION_ERROR,
    message,
    0,
    null,
  );
}

function validateImage(image: UploadImage): void {
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(image.type)) {
    throw invalidInput(
      'Formato inválido. Utilize JPEG, PNG ou WebP.',
    );
  }

  if (!Number.isFinite(image.size) || image.size <= 0) {
    throw invalidInput(
      'Não foi possível verificar o tamanho da imagem.',
    );
  }

  if (image.size > MAX_IMAGE_SIZE) {
    throw invalidInput(
      'A imagem deve possuir no máximo 5 MB.',
    );
  }
}

function buildRewardPayload(
  fields: CreateRewardInput | UpdateRewardInput,
  image?: UploadImage,
): CreateRewardInput | UpdateRewardInput | FormData {
  if (!image) {
    return fields;
  }

  validateImage(image);

  const formData = new FormData();

  appendFormFields(formData, { ...fields });

  appendImageToFormData(
    formData,
    'image',
    image,
  );

  return formData;
}

export async function getRewards(
  familyId: string,
): Promise<RewardSummary[]> {
  const family = await getFamilyById(familyId);

  return family.rewards;
}

export async function getRewardById(
  familyId: string,
  rewardId: string,
): Promise<RewardResponse> {
  const { data } = await apiClient.get<
    ApiSuccessBody<unknown>
  >(
    rewardEndpoint(familyId, rewardId),
  );

  return parseResponse(
    rewardResponseSchema,
    data.data,
  );
}

export async function createReward(
  familyId: string,
  input: CreateRewardInput,
  image?: UploadImage,
): Promise<RewardResponse> {
  const fields = validateInput(
    createRewardSchema,
    input,
  );

  const payload = buildRewardPayload(
    fields,
    image,
  );

  const { data } = await apiClient.post<
    ApiSuccessBody<unknown>
  >(
    rewardsEndpoint(familyId),
    payload,
  );

  return parseResponse(
    rewardResponseSchema,
    data.data,
  );
}

export async function updateReward(
  familyId: string,
  rewardId: string,
  input: UpdateRewardInput,
  image?: UploadImage,
): Promise<RewardResponse> {
  const fields = validateInput(
    updateRewardSchema,
    input,
  );

  const hasChanges = Object.values(fields).some(
    (value) => value !== undefined,
  );

  if (!hasChanges && !image) {
    throw invalidInput(
      'Altere pelo menos um campo ou a imagem.',
    );
  }

  if (image && fields.removeImage === true) {
    throw invalidInput(
      'Não é possível trocar e remover a imagem ao mesmo tempo.',
    );
  }

  const payload = buildRewardPayload(
    fields,
    image,
  );

  const { data } = await apiClient.patch<
    ApiSuccessBody<unknown>
  >(
    rewardEndpoint(familyId, rewardId),
    payload,
  );

  return parseResponse(
    rewardResponseSchema,
    data.data,
  );
}

export async function deleteReward(
  familyId: string,
  rewardId: string,
): Promise<void> {
  await apiClient.delete(
    rewardEndpoint(familyId, rewardId),
  );
}