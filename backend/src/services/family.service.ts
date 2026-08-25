import { randomInt } from 'node:crypto';

import {
  findById as findChildById,
  update as updateChildRecord,
} from '../repositories/childAuth.repository.js';
import {
  create,
  findByInviteCode,
  findResponsibleLink,
  addResponsibleToFamily,
  removeResponsibleFromFamily as removerVinculoResponsavel,
  addChildToFamily as vincularCrianca,
  removeChildFromFamily as removerVinculoCrianca,
  findChildLink,
  listChildrenByFamily,
} from '../repositories/family.repository.js';

import { ERROR_CODES } from '@/constants/error-codes.js';
import { HTTP_STATUS } from '@/constants/http-status.js';
import { AppError } from '@/errors/app-error.js';

const CARACTERES_VALIDOS =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

function gerarCodigoAleatorio(tamanho: number): string {
  let codigo = '';
  for (let i = 0; i < tamanho; i++) {
    const indice = randomInt(0, CARACTERES_VALIDOS.length);
    codigo += CARACTERES_VALIDOS[indice];
  }
  return codigo;
}

async function gerarInviteCodeUnico(): Promise<string> {
  let codigo: string;
  let jaExiste;

  do {
    codigo = gerarCodigoAleatorio(6);
    jaExiste = await findByInviteCode(codigo);
  } while (jaExiste);

  return codigo;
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
  const family = await findByInviteCode(inviteCode);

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

  if (!vinculo){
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

