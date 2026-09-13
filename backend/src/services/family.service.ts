import {
  findById as findChildById,
  update as updateChildRecord,
} from '../repositories/childAuth.repository.js';
import {
  create,
  findResponsibleLink,
  addResponsibleToFamily,
  removeResponsibleFromFamily as removerVinculoResponsavel,
  addChildToFamily as vincularCrianca,
  removeChildFromFamily as removerVinculoCrianca,
  findChildLink,
  listChildrenByFamily,
  findFamilyByInviteCode,
} from '../repositories/family.repository.js';

import { ERROR_CODES } from '@/constants/error-codes.js';
import { HTTP_STATUS } from '@/constants/http-status.js';
import { AppError } from '@/errors/app-error.js';
import { generateInviteCode } from '@/utils/familyCode.js';

async function gerarInviteCodeUnico(): Promise<string> {
  const MAX_TENTATIVAS = 10;

  for (let i = 0; i < MAX_TENTATIVAS; i++) {
    const codigo = generateInviteCode();

    const jaExiste = await findFamilyByInviteCode(codigo);

    if (!jaExiste) {
      return codigo;
    }
  }

  throw new AppError(
    HTTP_STATUS.INTERNAL_SERVER_ERROR,
    ERROR_CODES.INTERNAL_SERVER_ERROR,
    'Não foi possível gerar um código de acesso único. Tente novamente.',
  );
}

export async function createFamily(
  data: { name: string },
  responsibleId: string,
) {
  const inviteCode = await gerarInviteCodeUnico();

  const family = await create({
    name: data.name,
    inviteCode,
  });

  await addResponsibleToFamily(family.id, responsibleId);
  return family;
}

export async function joinFamilyByInviteCode(
  inviteCode: string,
  responsibleId: string,
) {
  const family = await findFamilyByInviteCode(inviteCode);

  if (!family) {
    throw new AppError(
      HTTP_STATUS.NOT_FOUND,
      ERROR_CODES.RESOURCE_NOT_FOUND,
      'Família não encontrada.',
    );
  }

  const jaEhMembro = await findResponsibleLink(family.id, responsibleId);

  if (jaEhMembro) {
    throw new AppError(
      HTTP_STATUS.CONFLICT,
      ERROR_CODES.CONFLICT,
      'Você já faz parte dessa família.',
    );
  }
  await addResponsibleToFamily(family.id, responsibleId);
}

export async function removeResponsibleFromFamily(
  familyId: string,
  responsibleIdToRemove: string,
  requesterId: string,
) {
  const EhFamiliar = await findResponsibleLink(familyId, requesterId);

  if (!EhFamiliar) {
    throw new AppError(
      HTTP_STATUS.FORBIDDEN,
      ERROR_CODES.FORBIDDEN,
      'Você não faz parte dessa família.',
    );
  }

  await removerVinculoResponsavel(familyId, responsibleIdToRemove);
}

export async function addChildToFamily(
  familyId: string,
  childId: string,
  requesterId: string,
) {
  const ehMembro = await findResponsibleLink(familyId, requesterId);

  if (!ehMembro) {
    throw new AppError(
      HTTP_STATUS.FORBIDDEN,
      ERROR_CODES.FORBIDDEN,
      'Você não faz parte dessa família.',
    );
  }

  await vincularCrianca(familyId, childId);
}

export async function removeChildFromFamily(
  familyId: string,
  childId: string,
  requesterId: string,
) {
  const ehMembro = await findResponsibleLink(familyId, requesterId);

  if (!ehMembro) {
    throw new AppError(
      HTTP_STATUS.FORBIDDEN,
      ERROR_CODES.FORBIDDEN,
      'Você não faz parte dessa família.',
    );
  }

  await removerVinculoCrianca(familyId, childId);
}

export async function listFamilyChildren(
  familyId: string,
  requesterId: string,
) {
  const ehMembro = await findResponsibleLink(familyId, requesterId);

  if (!ehMembro) {
    throw new AppError(
      HTTP_STATUS.FORBIDDEN,
      ERROR_CODES.FORBIDDEN,
      'Você não faz parte dessa família.',
    );
  }

  return listChildrenByFamily(familyId);
}

export async function getFamilyChild(
  familyId: string,
  childId: string,
  requesterId: string,
) {
  const ehMembro = await findResponsibleLink(familyId, requesterId);

  if (!ehMembro) {
    throw new AppError(
      HTTP_STATUS.FORBIDDEN,
      ERROR_CODES.FORBIDDEN,
      'Você não faz parte dessa família.',
    );
  }

  const vinculo = await findChildLink(familyId, childId);

  if (!vinculo) {
    throw new AppError(
      HTTP_STATUS.FORBIDDEN,
      ERROR_CODES.FORBIDDEN,
      'Essa criança não pertence a essa família',
    );
  }
  return findChildById(childId);
}

export async function updateFamilyChild(
  familyId: string,
  childId: string,
  requesterId: string,
  data: { name?: string; photoUrl?: string },
) {
  const ehMembro = await findResponsibleLink(familyId, requesterId);

  if (!ehMembro) {
    throw new AppError(
      HTTP_STATUS.FORBIDDEN,
      ERROR_CODES.FORBIDDEN,
      'Você não faz parte dessa família.',
    );
  }
  const vinculo = await findChildLink(familyId, childId);

  if (!vinculo) {
    throw new AppError(
      HTTP_STATUS.NOT_FOUND,
      ERROR_CODES.RESOURCE_NOT_FOUND,
      'Essa criança não pertence a essa família.',
    );
  }

  return updateChildRecord(childId, data);
}
