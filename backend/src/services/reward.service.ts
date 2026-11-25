import { AUTH_ROLES, type AuthRole } from '@/constants/auth.js';
import { ERROR_CODES } from '@/constants/error-codes.js';
import { HTTP_STATUS } from '@/constants/http-status.js';
import { STORAGE_FOLDERS } from '@/constants/storage.js';
import { AppError } from '@/errors/app-error.js';
import {
  create,
  findByIdInFamily,
  remove,
  update,
  type RewardData,
} from '@/repositories/reward.repository.js';
import {
  requireFamilyMember,
  requireFamilyResponsible,
} from '@/services/familyAccess.service.js';
import {
  discardFile,
  saveFile,
  withImageUrl,
} from '@/services/file.service.js';
import { removeUndefined } from '@/utils/remove-undefined.js';
import type { CreateRewardInput } from '@/validations/reward/create.schema.js';
import { rewardResponseSchema } from '@/validations/reward/response.schema.js';
import type { UpdateRewardInput } from '@/validations/reward/update.schema.js';

type Actor = {
  id: string;
  role: AuthRole;
};

async function toRewardResponse(reward: RewardData) {
  return rewardResponseSchema.parse(await withImageUrl(reward));
}

async function findRewardOrFail(
  familyId: string,
  rewardId: string,
  onlyActive: boolean,
) {
  const reward = await findByIdInFamily(familyId, rewardId, onlyActive);

  if (!reward) {
    throw new AppError(
      HTTP_STATUS.NOT_FOUND,
      ERROR_CODES.RESOURCE_NOT_FOUND,
      'Recompensa não encontrada.',
    );
  }

  return reward;
}

export async function createReward(
  familyId: string,
  responsibleId: string,
  data: CreateRewardInput,
  file?: Express.Multer.File,
) {
  await requireFamilyResponsible(familyId, responsibleId);

  const image = file
    ? await saveFile(file, STORAGE_FOLDERS.REWARD_IMAGES)
    : undefined;

  let reward: RewardData;

  try {
    reward = await create({
      familyId,
      name: data.name,
      type: data.type,
      costPoints: data.costPoints,
      active: data.active,
      ...(data.description !== undefined
        ? { description: data.description }
        : {}),
      ...(data.redemptionLimit !== undefined
        ? { redemptionLimit: data.redemptionLimit }
        : {}),
      ...(image ? { imageFileId: image.id } : {}),
    });
  } catch (error) {
    if (image) {
      await discardFile(image);
    }

    throw error;
  }

  return toRewardResponse(reward);
}

export async function getReward(
  familyId: string,
  rewardId: string,
  actor: Actor,
) {
  await requireFamilyMember(familyId, actor.id, actor.role);

  const reward = await findRewardOrFail(
    familyId,
    rewardId,
    actor.role === AUTH_ROLES.CHILD,
  );

  return toRewardResponse(reward);
}

export async function updateReward(
  familyId: string,
  rewardId: string,
  responsibleId: string,
  data: UpdateRewardInput,
  file?: Express.Multer.File,
) {
  await requireFamilyResponsible(familyId, responsibleId);

  const currentReward = await findRewardOrFail(familyId, rewardId, false);

  const { removeImage, ...fields } = data;

  const hasFields = Object.values(fields).some((value) => value !== undefined);

  if (!hasFields && removeImage === undefined && !file) {
    throw new AppError(
      HTTP_STATUS.BAD_REQUEST,
      ERROR_CODES.INVALID_INPUT,
      'Informe pelo menos um campo ou uma imagem para atualizar.',
    );
  }

  if (file && removeImage === true) {
    throw new AppError(
      HTTP_STATUS.BAD_REQUEST,
      ERROR_CODES.INVALID_INPUT,
      'Não é possível enviar uma imagem e removê-la na mesma requisição.',
    );
  }

  const { redemptionLimit } = fields;

  if (
    redemptionLimit !== undefined &&
    redemptionLimit !== null &&
    redemptionLimit < currentReward.redeemedQuantity
  ) {
    throw new AppError(
      HTTP_STATUS.CONFLICT,
      ERROR_CODES.CONFLICT,
      'O limite de resgates não pode ser menor que a quantidade já resgatada.',
    );
  }

  const newImage = file
    ? await saveFile(file, STORAGE_FOLDERS.REWARD_IMAGES)
    : undefined;

  const imageChange = newImage
    ? { imageFileId: newImage.id }
    : removeImage === true
      ? { imageFileId: null }
      : {};

  let updatedReward: RewardData;

  try {
    updatedReward = await update(familyId, rewardId, {
      ...removeUndefined(fields),
      ...imageChange,
    });
  } catch (error) {
    if (newImage) {
      await discardFile(newImage);
    }

    throw error;
  }

  const imageWasChanged = newImage !== undefined || removeImage === true;

  if (imageWasChanged && currentReward.image) {
    await discardFile(currentReward.image);
  }

  return toRewardResponse(updatedReward);
}

export async function deleteReward(
  familyId: string,
  rewardId: string,
  responsibleId: string,
) {
  await requireFamilyResponsible(familyId, responsibleId);

  const currentReward = await findRewardOrFail(familyId, rewardId, false);

  await remove(familyId, rewardId);

  if (currentReward.image) {
    await discardFile(currentReward.image);
  }
}
