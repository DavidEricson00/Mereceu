import {
  findById as findChildById,
  listByFamily,
} from '../repositories/child.repository.js';
import {
  findResponsibleLink,
  findChildLink,
} from '../repositories/family.repository.js';

import { ERROR_CODES } from '@/constants/error-codes.js';
import { HTTP_STATUS } from '@/constants/http-status.js';
import { AppError } from '@/errors/app-error.js';

export async function listChildrenInFamily(
  familyId: string,
  requesterId: string,
) {
  const responsibleLink = await findResponsibleLink(
    familyId,
    requesterId,
  );

  if (!responsibleLink) {
    throw new AppError(
      HTTP_STATUS.FORBIDDEN,
      ERROR_CODES.FORBIDDEN,
      'Você não faz parte dessa família.',
    );
  }

  return listByFamily(familyId);
}

export async function getChildInFamily(
  familyId: string,
  childId: string,
  requesterId: string,
) {
  const responsibleLink = await findResponsibleLink(
    familyId,
    requesterId,
  );

  if (!responsibleLink) {
    throw new AppError(
      HTTP_STATUS.FORBIDDEN,
      ERROR_CODES.FORBIDDEN,
      'Você não faz parte dessa família.',
    );
  }

  const childLink = await findChildLink(familyId, childId);

  if (!childLink) {
    throw new AppError(
      HTTP_STATUS.NOT_FOUND,
      ERROR_CODES.RESOURCE_NOT_FOUND,
      'Essa criança não pertence a essa família.',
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

  return child;
}
