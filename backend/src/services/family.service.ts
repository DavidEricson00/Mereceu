import { findById as findChildById } from '../repositories/child.repository.js';
import {
  create,
  findByInviteCode,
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
import { FamilyRole } from '@/generated/prisma/browser.js';
import { generateInviteCode } from '@/utils/familyCode.js';
import type { CreateFamilyInput } from '@/validations/family/create.schema.js';
import { familyCreatedResponseSchema } from '@/validations/family/response.schema.js';

async function generateUniqueInviteCode(): Promise<string> {
  const MAX_ATTEMPTS = 10;

  for (let i = 0; i < MAX_ATTEMPTS; i++) {
    const code = generateInviteCode();

    const existingFamily = await findByInviteCode(code);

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

async function validateResponsibleAccess(
  familyId: string,
  responsibleId: string,
) {
  const responsibleLink = await findResponsibleLink(
    familyId,
    responsibleId,
  );

  if (!responsibleLink) {
    throw new AppError(
      HTTP_STATUS.FORBIDDEN,
      ERROR_CODES.FORBIDDEN,
      'Você não faz parte dessa família.',
    );
  }

  return responsibleLink;
}

async function validateResponsibleNotInFamily(
  familyId: string,
  responsibleId: string,
) {
  const responsibleLink = await findResponsibleLink(
    familyId,
    responsibleId,
  );

  if (responsibleLink) {
    throw new AppError(
      HTTP_STATUS.CONFLICT,
      ERROR_CODES.CONFLICT,
      'Você já faz parte dessa família.',
    );
  }
}

async function validateChildInFamily(
  familyId: string,
  childId: string,
) {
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

  return childLink;
}

async function validateChildNotInFamily(
  familyId: string,
  childId: string,
) {
  const childLink = await findChildLink(
    familyId,
    childId,
  );

  if (childLink) {
    throw new AppError(
      HTTP_STATUS.CONFLICT,
      ERROR_CODES.CONFLICT,
      'Essa criança já pertence a essa família.',
    );
  }
}

export async function createFamily(
  data: CreateFamilyInput,
  responsibleId: string,
) {
  const inviteCode = await generateUniqueInviteCode();

  const family = await create({
    name: data.name,
    inviteCode,
  });

  const responsibleLink = await addResponsibleToFamily(
    family.id,
    responsibleId,
    FamilyRole.ADMINISTRADOR,
  );

  return familyCreatedResponseSchema.parse({
    ...family,
    role: responsibleLink.role,
  });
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

  await validateResponsibleNotInFamily(
    family.id,
    responsibleId,
  );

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
  await validateResponsibleAccess(
    familyId,
    requesterId,
  );

  await validateResponsibleAccess(
    familyId,
    responsibleIdToRemove,
  );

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
  await validateResponsibleAccess(
    familyId,
    requesterId,
  );

  const child = await findChildById(childId);

  if (!child) {
    throw new AppError(
      HTTP_STATUS.NOT_FOUND,
      ERROR_CODES.RESOURCE_NOT_FOUND,
      'Criança não encontrada.',
    );
  }

  await validateChildNotInFamily(
    familyId,
    childId,
  );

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
  await validateResponsibleAccess(
    familyId,
    requesterId,
  );

  await validateChildInFamily(
    familyId,
    childId,
  );

  await removeChildLink(
    familyId,
    childId,
  );
}
