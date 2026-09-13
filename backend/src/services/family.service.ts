import { findById as findChildById } from '../repositories/child.repository.js';
import {
  create,
  findFamilyByInviteCode,
  findResponsibleLink,
  addResponsibleToFamily,
  removeResponsibleFromFamily as removeResponsibleLink,
  addChildToFamily as addChildLink,
  removeChildFromFamily as removeChildLink,
  findChildLink,
} from '../repositories/family.repository.js';

import { ERROR_CODES } from '@/constants/error-codes.js';
import { HTTP_STATUS } from '@/constants/http-status.js';
import { AppError } from '@/errors/app-error.js';
import { generateInviteCode } from '@/utils/familyCode.js';

async function generateUniqueInviteCode(): Promise<string> {
  const MAX_ATTEMPTS = 10;

  for (let i = 0; i < MAX_ATTEMPTS; i++) {
    const code = generateInviteCode();

    const existingFamily = await findFamilyByInviteCode(code);

    if (!existingFamily) {
      return code;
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
  const inviteCode = await generateUniqueInviteCode();

  const family = await create({
    name: data.name,
    inviteCode,
  });

  await addResponsibleToFamily(
    family.id,
    responsibleId,
  );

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

  const existingLink = await findResponsibleLink(
    family.id,
    responsibleId,
  );

  if (existingLink) {
    throw new AppError(
      HTTP_STATUS.CONFLICT,
      ERROR_CODES.CONFLICT,
      'Você já faz parte dessa família.',
    );
  }

  await addResponsibleToFamily(
    family.id,
    responsibleId,
  );
}

export async function removeResponsibleFromFamily(
  familyId: string,
  responsibleIdToRemove: string,
  requesterId: string,
) {
  const requesterLink = await findResponsibleLink(
    familyId,
    requesterId,
  );

  if (!requesterLink) {
    throw new AppError(
      HTTP_STATUS.FORBIDDEN,
      ERROR_CODES.FORBIDDEN,
      'Você não faz parte dessa família.',
    );
  }

  const targetLink = await findResponsibleLink(
    familyId,
    responsibleIdToRemove,
  );

  if (!targetLink) {
    throw new AppError(
      HTTP_STATUS.NOT_FOUND,
      ERROR_CODES.RESOURCE_NOT_FOUND,
      'Responsável não pertence a essa família.',
    );
  }

  await removeResponsibleLink(
    familyId,
    responsibleIdToRemove,
  );
}

export async function addChildToFamily(
  familyId: string,
  childId: string,
  requesterId: string,
) {
  const requesterLink = await findResponsibleLink(
    familyId,
    requesterId,
  );

  if (!requesterLink) {
    throw new AppError(
      HTTP_STATUS.FORBIDDEN,
      ERROR_CODES.FORBIDDEN,
      'Você não faz parte dessa família.',
    );
  }

  const child = await findChildById(childId);

  if (!child) {
    throw new AppError(
      HTTP_STATUS.NOT_FOUND,
      ERROR_CODES.RESOURCE_NOT_FOUND,
      'Criança não encontrada.',
    );
  }

  const existingLink = await findChildLink(
    familyId,
    childId,
  );

  if (existingLink) {
    throw new AppError(
      HTTP_STATUS.CONFLICT,
      ERROR_CODES.CONFLICT,
      'Essa criança já pertence a essa família.',
    );
  }

  await addChildLink(
    familyId,
    childId,
  );
}

export async function removeChildFromFamily(
  familyId: string,
  childId: string,
  requesterId: string,
) {
  const requesterLink = await findResponsibleLink(
    familyId,
    requesterId,
  );

  if (!requesterLink) {
    throw new AppError(
      HTTP_STATUS.FORBIDDEN,
      ERROR_CODES.FORBIDDEN,
      'Você não faz parte dessa família.',
    );
  }

  const childLink = await findChildLink(
    familyId,
    childId,
  );

  if (!childLink) {
    throw new AppError(
      HTTP_STATUS.NOT_FOUND,
      ERROR_CODES.RESOURCE_NOT_FOUND,
      'Essa criança não pertence a essa família.',
    );
  }

  await removeChildLink(
    familyId,
    childId,
  );
}
