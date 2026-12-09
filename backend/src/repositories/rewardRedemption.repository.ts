import prisma from '@config/prisma.js';

import type { RewardRedemptionStatus } from '@/constants/enums.js';
import type { Prisma } from '@/generated/prisma/client.js';
import { photoSelect } from '@/repositories/file.repository.js';

export type Tx = Prisma.TransactionClient;

export type ListRedemptionsFilter = {
  familyId: string;
  status?: RewardRedemptionStatus;
  childId?: string;
};

const redemptionSelect = {
  id: true,
  familyId: true,
  rewardId: true,
  rewardName: true,
  costPoints: true,
  status: true,
  approvedById: true,
  createdAt: true,
  approvedAt: true,
  child: { select: { id: true, name: true, photo: photoSelect } },
} as const;

export async function findActiveReward(
  tx: Tx,
  familyId: string,
  rewardId: string,
) {
  return tx.reward.findFirst({
    where: { id: rewardId, familyId, active: true },
    select: { id: true, name: true, costPoints: true },
  });
}

// Reserva atômica de pontos: só decrementa se a criança estiver ativa na família e o saldo cobrir o custo.
export async function reservePoints(
  tx: Tx,
  familyId: string,
  childId: string,
  costPoints: number,
): Promise<number> {
  const { count } = await tx.familyChild.updateMany({
    where: { familyId, childId, leftAt: null, points: { gte: costPoints } },
    data: { points: { decrement: costPoints } },
  });

  return count;
}

// Reserva atômica de unidade: o Prisma não compara duas colunas no updateMany.
export async function reserveRewardUnit(
  tx: Tx,
  familyId: string,
  rewardId: string,
): Promise<number> {
  return tx.$executeRaw`
    UPDATE "reward"
    SET "redeemedQuantity" = "redeemedQuantity" + 1
    WHERE "id" = ${rewardId}::uuid
      AND "familyId" = ${familyId}::uuid
      AND "active" = true
      AND ("redemptionLimit" IS NULL OR "redeemedQuantity" < "redemptionLimit")`;
}

export async function releaseRewardUnit(
  tx: Tx,
  familyId: string,
  rewardId: string,
): Promise<void> {
  await tx.reward.updateMany({
    where: { id: rewardId, familyId, redeemedQuantity: { gt: 0 } },
    data: { redeemedQuantity: { decrement: 1 } },
  });
}

// Devolução: inclui vínculos com leftAt preenchido para preservar os pontos se a criança voltar.
export async function refundPoints(
  tx: Tx,
  familyId: string,
  childId: string,
  costPoints: number,
): Promise<void> {
  await tx.familyChild.updateMany({
    where: { familyId, childId },
    data: { points: { increment: costPoints } },
  });
}

export async function createRedemption(
  tx: Tx,
  data: {
    familyId: string;
    rewardId: string;
    childId: string;
    rewardName: string;
    costPoints: number;
  },
) {
  return tx.rewardRedemption.create({ data, select: redemptionSelect });
}

// Transição condicional: é ela que impede aprovação dupla e aprovar+recusar juntos.
export async function transitionFromPending(
  tx: Tx,
  familyId: string,
  redemptionId: string,
  status: Exclude<RewardRedemptionStatus, 'PENDENTE'>,
  approvedById: string,
): Promise<number> {
  const { count } = await tx.rewardRedemption.updateMany({
    where: { id: redemptionId, familyId, status: 'PENDENTE' },
    data: { status, approvedById, approvedAt: new Date() },
  });

  return count;
}

export async function existsInFamily(
  tx: Tx,
  familyId: string,
  redemptionId: string,
): Promise<boolean> {
  const found = await tx.rewardRedemption.findFirst({
    where: { id: redemptionId, familyId },
    select: { id: true },
  });

  return found !== null;
}

export async function findById(tx: Tx, redemptionId: string) {
  return tx.rewardRedemption.findUniqueOrThrow({
    where: { id: redemptionId },
    select: redemptionSelect,
  });
}

export async function list({
  familyId,
  status,
  childId,
}: ListRedemptionsFilter) {
  return prisma.rewardRedemption.findMany({
    where: {
      familyId,
      ...(status ? { status } : {}),
      ...(childId ? { childId } : {}),
    },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    select: redemptionSelect,
  });
}
