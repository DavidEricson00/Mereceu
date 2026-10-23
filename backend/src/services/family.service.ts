/* eslint-disable @typescript-eslint/no-unused-vars */
import {
  create,
  findByInviteCode,
  findResponsibleLink,
  addResponsible,
  addChild,
  removeResponsible,
  findChildLink,
  findAllByUserId,
  findDetailsById,
  findById,
  update,
  remove,
  updateInviteCode,
  updateRole,
  countAdministrators,
  removeChild,
} from '../repositories/family.repository.js';

import { withPhotoUrl } from './file.service.js';

import { AUTH_ROLES, type AuthRole } from '@/constants/auth.js';
import { ERROR_CODES } from '@/constants/error-codes.js';
import { HTTP_STATUS } from '@/constants/http-status.js';
import { AppError } from '@/errors/app-error.js';
import { FamilyRole } from '@/generated/prisma/browser.js';
import {
  findPublicById,
  findPublicByUsername,
} from '@/repositories/child.repository.js';
import type { StoredPhoto } from '@/repositories/file.repository.js';
import { generateInviteCode } from '@/utils/familyCode.js';
import type { AddChildFamilyInput } from '@/validations/family/add-child.schema.js';
import type { CreateFamilyInput } from '@/validations/family/create.schema.js';
import type { FamilyIdParams } from '@/validations/family/family-params.schema.js';
import type { JoinFamilyInput } from '@/validations/family/join.schema.js';
import type { RemoveChildFamilyInput } from '@/validations/family/remove-child.schema.js';
import {
  familyChildResponseSchema,
  familyCreatedResponseSchema,
  familyDetailsPublicSchema,
  familyDetailsSchema,
  familyResponsibleRoleResponseSchema,
  familySummaryAdminSchema,
  familySummarySchema,
} from '@/validations/family/response.schema.js';
import type { UpdateRoleInput } from '@/validations/family/update-role.schema.js';
import type { UpdateFamilyInput } from '@/validations/family/update.schema.js';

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

async function findFamilyOrFail(familyId: string) {
  const family = await findById(familyId);

  if (!family) {
    throw new AppError(
      HTTP_STATUS.NOT_FOUND,
      ERROR_CODES.RESOURCE_NOT_FOUND,
      'Família não encontrada.',
    );
  }

  return family;
}

async function validateResponsibleAccess(
  familyId: string,
  responsibleId: string,
) {
  const responsibleLink = await findResponsibleLink(familyId, responsibleId);

  if (!responsibleLink) {
    throw new AppError(
      HTTP_STATUS.FORBIDDEN,
      ERROR_CODES.FORBIDDEN,
      'Você não faz parte dessa família.',
    );
  }

  return responsibleLink;
}

async function validateAdminAccess(familyId: string, responsibleId: string) {
  const responsibleLink = await validateResponsibleAccess(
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

async function validateResponsibleNotInFamily(
  familyId: string,
  responsibleId: string,
) {
  const responsibleLink = await findResponsibleLink(familyId, responsibleId);

  if (responsibleLink) {
    throw new AppError(
      HTTP_STATUS.CONFLICT,
      ERROR_CODES.CONFLICT,
      'Você já faz parte dessa família.',
    );
  }
}

async function validateChildInFamily(familyId: string, childId: string) {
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

async function validateChildNotInFamily(familyId: string, childId: string) {
  const childLink = await findChildLink(familyId, childId);

  if (childLink) {
    throw new AppError(
      HTTP_STATUS.CONFLICT,
      ERROR_CODES.CONFLICT,
      'A criança já faz parte dessa família.',
    );
  }
}

async function validateUserAccess(
  familyId: string,
  userId: string,
  userRole: AuthRole,
) {
  if (userRole === AUTH_ROLES.RESPONSIBLE) {
    return validateResponsibleAccess(familyId, userId);
  }

  if (userRole === AUTH_ROLES.CHILD) {
    return validateChildInFamily(familyId, userId);
  }

  throw new AppError(
    HTTP_STATUS.FORBIDDEN,
    ERROR_CODES.FORBIDDEN,
    'Tipo de usuário não permitido.',
  );
}

async function validateFamilyHasAnotherAdministrator(familyId: string) {
  const administratorCount = await countAdministrators(familyId);

  if (administratorCount <= 1) {
    throw new AppError(
      HTTP_STATUS.CONFLICT,
      ERROR_CODES.CONFLICT,
      'A família precisa ter pelo menos um administrador.',
    );
  }
}

async function joinResponsibleToFamily(
  familyId: string,
  responsibleId: string,
) {
  await validateResponsibleNotInFamily(familyId, responsibleId);

  return addResponsible(familyId, responsibleId, FamilyRole.RESPONSAVEL);
}

async function joinChildToFamily(familyId: string, childId: string) {
  await validateChildNotInFamily(familyId, childId);

  return addChild(familyId, childId);
}

async function withMemberPhotoUrls<
  F extends {
    children: { child: { photo: StoredPhoto } }[];
    responsibles: { responsible: { photo: StoredPhoto } }[];
  },
>(family: F) {
  const children = await Promise.all(
    family.children.map(async (link) => ({
      ...link,
      child: await withPhotoUrl(link.child),
    })),
  );

  const responsibles = await Promise.all(
    family.responsibles.map(async (link) => ({
      ...link,
      responsible: await withPhotoUrl(link.responsible),
    })),
  );

  return { ...family, children, responsibles };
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

  const responsibleLink = await addResponsible(
    family.id,
    responsibleId,
    FamilyRole.ADMINISTRADOR,
  );

  return familyCreatedResponseSchema.parse({
    ...family,
    role: responsibleLink.role,
  });
}

export async function getUserFamilies(userId: string, userRole: AuthRole) {
  const families = await findAllByUserId(userId, userRole);

  if (userRole === AUTH_ROLES.CHILD) {
    return families.map((family) => {
      const { inviteCode, ...familyWithoutCode } = family;

      return familySummarySchema.parse(familyWithoutCode);
    });
  }

  return Promise.all(
    families.map(async (family) => {
      const responsibleLink = await findResponsibleLink(family.id, userId);

      if (responsibleLink?.role !== FamilyRole.ADMINISTRADOR) {
        const { inviteCode, ...familyWithoutCode } = family;

        return familySummarySchema.parse(familyWithoutCode);
      }

      return familySummaryAdminSchema.parse(family);
    }),
  );
}

export async function getFamilyById(
  userId: string,
  userRole: AuthRole,
  data: FamilyIdParams,
) {
  const family = await findDetailsById(data.familyId);

  if (!family) {
    throw new AppError(
      HTTP_STATUS.NOT_FOUND,
      ERROR_CODES.RESOURCE_NOT_FOUND,
      'Família não encontrada.',
    );
  }

  await validateUserAccess(family.id, userId, userRole);

  const familyWithPhotos = await withMemberPhotoUrls(family);

  if (userRole === AUTH_ROLES.CHILD) {
    const { inviteCode, ...familyWithoutCode } = familyWithPhotos;

    return familyDetailsPublicSchema.parse(familyWithoutCode);
  }

  const responsibleLink = await validateResponsibleAccess(family.id, userId);

  if (responsibleLink.role !== FamilyRole.ADMINISTRADOR) {
    const { inviteCode, ...familyWithoutCode } = familyWithPhotos;

    return familyDetailsPublicSchema.parse(familyWithoutCode);
  }

  return familyDetailsSchema.parse(familyWithPhotos);
}

export async function joinFamilyByInviteCode(
  data: JoinFamilyInput,
  userId: string,
  userRole: AuthRole,
) {
  const family = await findByInviteCode(data.inviteCode);

  if (!family) {
    throw new AppError(
      HTTP_STATUS.NOT_FOUND,
      ERROR_CODES.RESOURCE_NOT_FOUND,
      'Família não encontrada.',
    );
  }

  if (userRole === AUTH_ROLES.RESPONSIBLE) {
    await joinResponsibleToFamily(family.id, userId);
  } else if (userRole === AUTH_ROLES.CHILD) {
    await joinChildToFamily(family.id, userId);
  } else {
    throw new AppError(
      HTTP_STATUS.FORBIDDEN,
      ERROR_CODES.FORBIDDEN,
      'Tipo de usuário não permitido.',
    );
  }

  return familySummarySchema.parse(family);
}

export async function updateFamily(
  data: UpdateFamilyInput,
  familyId: string,
  userId: string,
) {
  const family = await findFamilyOrFail(familyId);

  await validateAdminAccess(family.id, userId);

  const updatedFamily = await update(familyId, data);

  return familySummaryAdminSchema.parse(updatedFamily);
}

export async function deleteFamily(familyId: string, userId: string) {
  const family = await findFamilyOrFail(familyId);

  await validateAdminAccess(family.id, userId);

  await remove(familyId);
}

export async function regenerateFamilyInviteCode(
  familyId: string,
  userId: string,
) {
  const family = await findFamilyOrFail(familyId);

  await validateAdminAccess(family.id, userId);

  const newInviteCode = await generateUniqueInviteCode();

  const updatedFamily = await updateInviteCode(familyId, newInviteCode);

  return familySummaryAdminSchema.parse(updatedFamily);
}
export async function updateResponsibleRole(
  familyId: string,
  responsibleIdToUpdate: string,
  requesterId: string,
  data: UpdateRoleInput,
) {
  const family = await findFamilyOrFail(familyId);

  await validateAdminAccess(family.id, requesterId);

  const responsibleLink = await validateResponsibleAccess(
    family.id,
    responsibleIdToUpdate,
  );

  if (responsibleLink.role === data.newRole) {
    throw new AppError(
      HTTP_STATUS.CONFLICT,
      ERROR_CODES.CONFLICT,
      'O responsável já possui essa função.',
    );
  }

  if (
    responsibleLink.role === FamilyRole.ADMINISTRADOR &&
    data.newRole === FamilyRole.RESPONSAVEL
  ) {
    await validateFamilyHasAnotherAdministrator(family.id);
  }

  const updatedResponsible = await updateRole(
    family.id,
    responsibleIdToUpdate,
    data.newRole,
  );

  return familyResponsibleRoleResponseSchema.parse(updatedResponsible);
}

export async function removeResponsibleFromFamily(
  familyId: string,
  responsibleIdToRemove: string,
  requesterId: string,
) {
  const family = await findFamilyOrFail(familyId);

  await validateAdminAccess(family.id, requesterId);

  if (responsibleIdToRemove === requesterId) {
    throw new AppError(
      HTTP_STATUS.FORBIDDEN,
      ERROR_CODES.FORBIDDEN,
      'Você não pode remover a si mesmo por essa operação.',
    );
  }

  const responsibleLink = await validateResponsibleAccess(
    family.id,
    responsibleIdToRemove,
  );

  if (responsibleLink.role === FamilyRole.ADMINISTRADOR) {
    await validateFamilyHasAnotherAdministrator(family.id);
  }

  await removeResponsible(family.id, responsibleIdToRemove);
}

export async function addChildToFamily(
  data: AddChildFamilyInput,
  familyId: string,
  userId: string,
) {
  const family = await findFamilyOrFail(familyId);

  await validateAdminAccess(family.id, userId);

  const child = await findPublicByUsername(data.username);

  if (!child) {
    throw new AppError(
      HTTP_STATUS.NOT_FOUND,
      ERROR_CODES.RESOURCE_NOT_FOUND,
      'Criança não encontrada.',
    );
  }

  await validateChildNotInFamily(family.id, child.id);

  const addedChild = await addChild(family.id, child.id);

  const childWithPhotoUrl = await withPhotoUrl(child);

  return familyChildResponseSchema.parse({
    ...addedChild,
    child: {
      id: childWithPhotoUrl.id,
      name: childWithPhotoUrl.name,
      username: childWithPhotoUrl.username,
      photoUrl: childWithPhotoUrl.photoUrl,
    },
  });
}

export async function removeChildFromFamily(
  data: RemoveChildFamilyInput,
  familyId: string,
  userId: string,
) {
  const family = await findFamilyOrFail(familyId);

  await validateAdminAccess(family.id, userId);

  const child = await findPublicById(data.childId);

  if (!child) {
    throw new AppError(
      HTTP_STATUS.NOT_FOUND,
      ERROR_CODES.RESOURCE_NOT_FOUND,
      'Criança não encontrada.',
    );
  }

  await validateChildInFamily(family.id, child.id);

  await removeChild(family.id, child.id);
}

export async function leaveFamily(
  familyId: string,
  userId: string,
  userRole: AuthRole,
) {
  const family = await findFamilyOrFail(familyId);

  if (userRole === AUTH_ROLES.RESPONSIBLE) {
    const responsibleLink = await validateResponsibleAccess(family.id, userId);

    if (responsibleLink.role === FamilyRole.ADMINISTRADOR) {
      await validateFamilyHasAnotherAdministrator(family.id);
    }

    await removeResponsible(family.id, userId);

    return;
  }

  if (userRole === AUTH_ROLES.CHILD) {
    await validateChildInFamily(family.id, userId);

    await removeChild(family.id, userId);

    return;
  }

  throw new AppError(
    HTTP_STATUS.FORBIDDEN,
    ERROR_CODES.FORBIDDEN,
    'Tipo de usuário não permitido.',
  );
}
