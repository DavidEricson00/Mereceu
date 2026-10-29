import prisma from '@config/prisma.js';

import type { RewardType } from '@/constants/reward.js';
import {
  photoSelect,
  type StoredPhoto,
} from '@/repositories/file.repository.js';

export type RewardData = {
  id: string;
  familyId: string;
  name: string;
  description: string | null;
  type: RewardType;
  costPoints: number;
  redemptionLimit: number | null;
  redeemedQuantity: number;
  active: boolean;
  createdAt: Date;
  image: StoredPhoto;
};

export type CreateRewardData = {
  familyId: string;
  name: string;
  description?: string | null;
  type: RewardType;
  costPoints: number;
  redemptionLimit?: number | null;
  active: boolean;
  imageFileId?: string;
};

export type UpdateRewardData = {
  name?: string;
  description?: string | null;
  type?: RewardType;
  costPoints?: number;
  redemptionLimit?: number | null;
  active?: boolean;
  imageFileId?: string | null;
};

const rewardSelect = {
  id: true,
  familyId: true,
  name: true,
  description: true,
  type: true,
  costPoints: true,
  redemptionLimit: true,
  redeemedQuantity: true,
  active: true,
  createdAt: true,
  image: photoSelect,
} as const;

export async function create(data: CreateRewardData): Promise<RewardData> {
  return prisma.reward.create({
    data,
    select: rewardSelect,
  });
}

// O filtro de visibilidade mora aqui: criança só enxerga recompensa ativa.
export async function findByIdInFamily(
  familyId: string,
  rewardId: string,
  onlyActive: boolean,
): Promise<RewardData | null> {
  return prisma.reward.findFirst({
    where: { id: rewardId, familyId, ...(onlyActive ? { active: true } : {}) },
    select: rewardSelect,
  });
}

export async function update(
  familyId: string,
  rewardId: string,
  data: UpdateRewardData,
): Promise<RewardData> {
  return prisma.reward.update({
    where: { id: rewardId, familyId },
    data,
    select: rewardSelect,
  });
}

export async function remove(
  familyId: string,
  rewardId: string,
): Promise<void> {
  await prisma.reward.delete({
    where: { id: rewardId, familyId },
  });
}

export async function findImagesByFamilyId(
  familyId: string,
): Promise<NonNullable<StoredPhoto>[]> {
  const rewards = await prisma.reward.findMany({
    where: { familyId, imageFileId: { not: null } },
    select: { image: photoSelect },
  });

  return rewards.flatMap(({ image }) => (image ? [image] : []));
}
