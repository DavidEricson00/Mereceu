import prisma from '@config/prisma.js';

import { AUTH_ROLES, type AuthRole } from '@/constants/auth.js';
import { ERROR_CODES } from '@/constants/error-codes.js';
import { HTTP_STATUS } from '@/constants/http-status.js';
import { AppError } from '@/errors/app-error.js';
import * as repo from '@/repositories/rewardRedemption.repository.js';
import {
  requireFamilyChild,
  requireFamilyMember,
  requireFamilyResponsible,
} from '@/services/familyAccess.service.js';
import { withPhotoUrl } from '@/services/file.service.js';
import type { ListRedemptionsQuery } from '@/validations/reward-redemption/list-query.schema.js';
import { rewardRedemptionResponseSchema } from '@/validations/reward-redemption/response.schema.js';

type Actor = { id: string; role: AuthRole };

type RedemptionRow = Awaited<ReturnType<typeof repo.findById>>;

function notFound(message: string) {
  return new AppError(
    HTTP_STATUS.NOT_FOUND,
    ERROR_CODES.RESOURCE_NOT_FOUND,
    message,
  );
}

function conflict(message: string) {
  return new AppError(HTTP_STATUS.CONFLICT, ERROR_CODES.CONFLICT, message);
}

// A URL da foto é resolvida fora da transação: é I/O de storage, não de banco.
async function toRedemptionResponse(redemption: RedemptionRow) {
  const child = await withPhotoUrl(redemption.child);

  return rewardRedemptionResponseSchema.parse({ ...redemption, child });
}

// Chamado quando a transição condicional não pegou nenhuma linha:
// ou o resgate não existe nessa família (404) ou já não está pendente (409).
async function failTransition(
  tx: repo.Tx,
  familyId: string,
  redemptionId: string,
): Promise<never> {
  if (await repo.existsInFamily(tx, familyId, redemptionId)) {
    throw conflict('O resgate não está mais pendente.');
  }

  throw notFound('Resgate não encontrado.');
}

export async function requestRedemption(
  familyId: string,
  rewardId: string,
  childId: string,
) {
  await requireFamilyChild(familyId, childId);

  // Qualquer throw dentro do callback reverte a transação inteira.
  const redemption = await prisma.$transaction(async (tx) => {
    const reward = await repo.findActiveReward(tx, familyId, rewardId);

    if (!reward) {
      throw notFound('Recompensa não encontrada.');
    }

    if (
      (await repo.reservePoints(tx, familyId, childId, reward.costPoints)) === 0
    ) {
      throw conflict('Saldo de pontos insuficiente.');
    }

    if ((await repo.reserveRewardUnit(tx, familyId, rewardId)) === 0) {
      const stillActive = await repo.findActiveReward(tx, familyId, rewardId);

      if (!stillActive) {
        throw notFound('Recompensa não encontrada.');
      }

      throw conflict('O limite de resgates da recompensa foi esgotado.');
    }

    return repo.createRedemption(tx, {
      familyId,
      rewardId,
      childId,
      rewardName: reward.name,
      costPoints: reward.costPoints,
    });
  });

  return toRedemptionResponse(redemption);
}

export async function approveRedemption(
  familyId: string,
  redemptionId: string,
  responsibleId: string,
) {
  await requireFamilyResponsible(familyId, responsibleId);

  const redemption = await prisma.$transaction(async (tx) => {
    const count = await repo.transitionFromPending(
      tx,
      familyId,
      redemptionId,
      'APROVADO',
      responsibleId,
    );

    if (count === 0) {
      await failTransition(tx, familyId, redemptionId);
    }

    // Aprovar não mexe em pontos nem em redeemedQuantity: a reserva já foi feita.
    return repo.findById(tx, redemptionId);
  });

  return toRedemptionResponse(redemption);
}

export async function rejectRedemption(
  familyId: string,
  redemptionId: string,
  responsibleId: string,
) {
  await requireFamilyResponsible(familyId, responsibleId);

  const redemption = await prisma.$transaction(async (tx) => {
    const count = await repo.transitionFromPending(
      tx,
      familyId,
      redemptionId,
      'RECUSADO',
      responsibleId,
    );

    if (count === 0) {
      await failTransition(tx, familyId, redemptionId);
    }

    const rejected = await repo.findById(tx, redemptionId);

    // Devolve o snapshot do custo; se a criança saiu da família, count = 0 e segue.
    await repo.refundPoints(
      tx,
      familyId,
      rejected.child.id,
      rejected.costPoints,
    );

    // Recompensa excluída (rewardId nulo): não há unidade para devolver.
    if (rejected.rewardId) {
      await repo.releaseRewardUnit(tx, familyId, rejected.rewardId);
    }

    return rejected;
  });

  return toRedemptionResponse(redemption);
}

export async function listRedemptions(
  familyId: string,
  actor: Actor,
  query: ListRedemptionsQuery,
) {
  await requireFamilyMember(familyId, actor.id, actor.role);

  // Criança só enxerga os próprios resgates, ignorando qualquer childId da query.
  const childId = actor.role === AUTH_ROLES.CHILD ? actor.id : query.childId;

  const redemptions = await repo.list({
    familyId,
    ...(query.status ? { status: query.status } : {}),
    ...(childId ? { childId } : {}),
  });

  return Promise.all(redemptions.map(toRedemptionResponse));
}
