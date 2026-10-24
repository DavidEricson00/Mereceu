
import { AUTH_ROLES, type AuthRole } from '@/constants/auth.js';
import { ERROR_CODES } from '@/constants/error-codes.js';
import { HTTP_STATUS } from '@/constants/http-status.js';
import { AppError } from '@/errors/app-error.js';
import { FamilyRole } from '@/generated/prisma/browser.js';
import {
  findResponsibleLink,
  findChildLink,
} from '@/repositories/family.repository.js';

export async function requireFamilyResponsible(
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

export async function requireFamilyAdmin(
  familyId: string,
  responsibleId: string,
) {
  const responsibleLink = await requireFamilyResponsible(
    familyId,
    responsibleId,
  );

  if (responsibleLink.role !== FamilyRole.ADMINISTRADOR) {
    throw new AppError(
      HTTP_STATUS.FORBIDDEN,
      ERROR_CODES.FORBIDDEN,
      'Apenas administradores podem realizar essa operação.',
    );
  }

  return responsibleLink;
}

export async function requireFamilyMember(
  familyId: string,
  userId: string,
  userRole: AuthRole,
) {
  if (userRole === AUTH_ROLES.RESPONSIBLE) {
    return requireFamilyResponsible(familyId, userId);
  }

  if (userRole === AUTH_ROLES.CHILD) {
    return requireFamilyChild(familyId, userId);
  }

  throw new AppError(
    HTTP_STATUS.FORBIDDEN,
    ERROR_CODES.FORBIDDEN,
    'Tipo de usuário não permitido.',
  );
}

export async function requireFamilyChild(
  familyId: string,
  childId: string,
) {
  const childLink = await findChildLink(familyId, childId);

  if (!childLink) {
    throw new AppError(
      HTTP_STATUS.NOT_FOUND,
      ERROR_CODES.RESOURCE_NOT_FOUND,
      'A criança não faz parte dessa família.',
    );
  }

  return childLink;
}
