/* eslint-disable @typescript-eslint/no-unused-vars */
import {
  addChild,
  create,
  findByInviteCode,
  findResponsibleLink,
  findChildLink,
  findChildPoints,
  addResponsible,
  removeResponsible,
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

import {
  requireFamilyAdmin,
  requireFamilyChild,
  requireFamilyMember,
  requireFamilyResponsible,
} from './familyAccess.service.js';
import { discardFile, withImageUrl, withPhotoUrl } from './file.service.js';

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
import { findImagesByFamilyId as findRewardImagesByFamilyId } from '@/repositories/reward.repository.js';
import {
  findImagesByFamilyId as findTaskImagesByFamilyId,
  findProofFilesByFamilyId as findTaskProofFilesByFamilyId,
} from '@/repositories/task.repository.js';
import { generateInviteCode } from '@/utils/familyCode.js';
import type { AddChildFamilyInput } from '@/validations/family/add-child.schema.js';
import type { CreateFamilyInput } from '@/validations/family/create.schema.js';
import type { FamilyIdParams } from '@/validations/family/family-params.schema.js';
import type { JoinFamilyInput } from '@/validations/family/join.schema.js';
import { childPointsResponseSchema } from '@/validations/family/points-response.schema.js';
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
import type { UpdateFamilyInput } from '@/validations/family/update.schema.ts';

type Actor = {
  id: string;
  role: AuthRole;
};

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

async function withRewardImageUrls<
  F extends { rewards: { image: StoredPhoto }[] },
>(family: F) {
  const rewards = await Promise.all(
    family.rewards.map((reward) => withImageUrl(reward)),
  );

  return { ...family, rewards };
}

export async function createFamily(data: CreateFamilyInput, actor: Actor) {
  const inviteCode = await generateUniqueInviteCode();

  const family = await create({
    name: data.name,
    inviteCode,
  });

  const responsibleLink = await addResponsible(
    family.id,
    actor.id,
    FamilyRole.ADMINISTRADOR,
  );

  return familyCreatedResponseSchema.parse({
    ...family,
    role: responsibleLink.role,
  });
}

export async function getUserFamilies(actor: Actor) {
  const families = await findAllByUserId(actor.id, actor.role);

  if (actor.role === AUTH_ROLES.CHILD) {
    return families.map((family) => {
      const { inviteCode, ...familyWithoutCode } = family;

      return familySummarySchema.parse(familyWithoutCode);
    });
  }

  return Promise.all(
    families.map(async (family) => {
      const responsibleLink = await findResponsibleLink(family.id, actor.id);

      if (responsibleLink?.role !== FamilyRole.ADMINISTRADOR) {
        const { inviteCode, ...familyWithoutCode } = family;

        return familySummarySchema.parse(familyWithoutCode);
      }

      return familySummaryAdminSchema.parse(family);
    }),
  );
}

export async function getFamilyById(actor: Actor, data: FamilyIdParams) {
  const family = await findDetailsById(data.familyId, actor.role);

  if (!family) {
    throw new AppError(
      HTTP_STATUS.NOT_FOUND,
      ERROR_CODES.RESOURCE_NOT_FOUND,
      'Família não encontrada.',
    );
  }

  await requireFamilyMember(family.id, actor.id, actor.role);

  const familyWithPhotos = await withRewardImageUrls(
    await withMemberPhotoUrls(family),
  );

  if (actor.role === AUTH_ROLES.CHILD) {
    const { inviteCode, ...familyWithoutCode } = familyWithPhotos;

    return familyDetailsPublicSchema.parse(familyWithoutCode);
  }

  const responsibleLink = await requireFamilyResponsible(family.id, actor.id);

  if (responsibleLink.role !== FamilyRole.ADMINISTRADOR) {
    const { inviteCode, ...familyWithoutCode } = familyWithPhotos;

    return familyDetailsPublicSchema.parse(familyWithoutCode);
  }

  return familyDetailsSchema.parse(familyWithPhotos);
}

export async function joinFamilyByInviteCode(
  data: JoinFamilyInput,
  actor: Actor,
) {
  const family = await findByInviteCode(data.inviteCode);

  if (!family) {
    throw new AppError(
      HTTP_STATUS.NOT_FOUND,
      ERROR_CODES.RESOURCE_NOT_FOUND,
      'Família não encontrada.',
    );
  }

  if (actor.role === AUTH_ROLES.RESPONSIBLE) {
    await joinResponsibleToFamily(family.id, actor.id);
  } else if (actor.role === AUTH_ROLES.CHILD) {
    await joinChildToFamily(family.id, actor.id);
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
  actor: Actor,
) {
  const family = await findFamilyOrFail(familyId);

  await requireFamilyAdmin(family.id, actor.id);

  const updatedFamily = await update(familyId, data);

  return familySummaryAdminSchema.parse(updatedFamily);
}

export async function deleteFamily(familyId: string, actor: Actor) {
  const family = await findFamilyOrFail(familyId);

  await requireFamilyAdmin(family.id, actor.id);

  const [rewardImages, taskImages, taskProofFiles] = await Promise.all([
    findRewardImagesByFamilyId(family.id),
    findTaskImagesByFamilyId(family.id),
    findTaskProofFilesByFamilyId(family.id),
  ]);

  await remove(familyId);

  await Promise.all(
    [...rewardImages, ...taskImages, ...taskProofFiles].map((image) =>
      discardFile(image),
    ),
  );
}

export async function regenerateFamilyInviteCode(
  familyId: string,
  actor: Actor,
) {
  const family = await findFamilyOrFail(familyId);

  await requireFamilyAdmin(family.id, actor.id);

  const newInviteCode = await generateUniqueInviteCode();

  const updatedFamily = await updateInviteCode(familyId, newInviteCode);

  return familySummaryAdminSchema.parse(updatedFamily);
}

export async function updateResponsibleRole(
  familyId: string,
  responsibleIdToUpdate: string,
  actor: Actor,
  data: UpdateRoleInput,
) {
  const family = await findFamilyOrFail(familyId);

  await requireFamilyAdmin(family.id, actor.id);

  const responsibleLink = await requireFamilyResponsible(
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
  actor: Actor,
) {
  const family = await findFamilyOrFail(familyId);

  await requireFamilyAdmin(family.id, actor.id);

  if (responsibleIdToRemove === actor.id) {
    throw new AppError(
      HTTP_STATUS.FORBIDDEN,
      ERROR_CODES.FORBIDDEN,
      'Você não pode remover a si mesmo por essa operação.',
    );
  }

  const responsibleLink = await requireFamilyResponsible(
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
  actor: Actor,
) {
  const family = await findFamilyOrFail(familyId);

  await requireFamilyAdmin(family.id, actor.id);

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
  actor: Actor,
) {
  const family = await findFamilyOrFail(familyId);

  await requireFamilyAdmin(family.id, actor.id);

  const child = await findPublicById(data.childId);

  if (!child) {
    throw new AppError(
      HTTP_STATUS.NOT_FOUND,
      ERROR_CODES.RESOURCE_NOT_FOUND,
      'Criança não encontrada.',
    );
  }

  await requireFamilyChild(family.id, child.id);

  await removeChild(family.id, child.id);
}

export async function getChildPointsInFamily(
  familyId: string,
  childId: string,
  actor: Actor,
) {
  if (actor.role === AUTH_ROLES.CHILD) {
    if (actor.id !== childId) {
      throw new AppError(
        HTTP_STATUS.NOT_FOUND,
        ERROR_CODES.RESOURCE_NOT_FOUND,
        'A criança não faz parte dessa família.',
      );
    }

    await requireFamilyChild(familyId, actor.id);
  } else if (actor.role === AUTH_ROLES.RESPONSIBLE) {
    await requireFamilyResponsible(familyId, actor.id);
  } else {
    throw new AppError(
      HTTP_STATUS.FORBIDDEN,
      ERROR_CODES.FORBIDDEN,
      'Tipo de usuário não permitido.',
    );
  }

  const childPoints = await findChildPoints(familyId, childId);

  if (!childPoints) {
    throw new AppError(
      HTTP_STATUS.NOT_FOUND,
      ERROR_CODES.RESOURCE_NOT_FOUND,
      'A criança não faz parte dessa família.',
    );
  }

  return childPointsResponseSchema.parse(childPoints);
}

export async function leaveFamily(familyId: string, actor: Actor) {
  const family = await findFamilyOrFail(familyId);

  if (actor.role === AUTH_ROLES.RESPONSIBLE) {
    const responsibleLink = await requireFamilyResponsible(family.id, actor.id);

    if (responsibleLink.role === FamilyRole.ADMINISTRADOR) {
      await validateFamilyHasAnotherAdministrator(family.id);
    }

    await removeResponsible(family.id, actor.id);

    return;
  }

  if (actor.role === AUTH_ROLES.CHILD) {
    await requireFamilyChild(family.id, actor.id);

    await removeChild(family.id, actor.id);

    return;
  }

  throw new AppError(
    HTTP_STATUS.FORBIDDEN,
    ERROR_CODES.FORBIDDEN,
    'Tipo de usuário não permitido.',
  );
}
