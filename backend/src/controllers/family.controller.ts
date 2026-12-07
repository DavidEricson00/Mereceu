import { HTTP_STATUS } from '@constants/http-status.js';
import { SUCCESS_CODES } from '@constants/success-codes.js';
import {
  addChildToFamily,
  createFamily,
  deleteFamily,
  getChildPointsInFamily,
  getFamilyById,
  getUserFamilies,
  joinFamilyByInviteCode,
  leaveFamily,
  regenerateFamilyInviteCode,
  removeChildFromFamily,
  removeResponsibleFromFamily,
  updateFamily,
  updateResponsibleRole as updateResponsibleRoleService,
} from '@services/family.service.js';
import { successResponse } from '@utils/api-response.js';
import { familyChildParamsSchema } from '@validations/family/family-child-params.schema.js';
import type { FamilyIdParams } from '@validations/family/family-params.schema.js';
import type { RemoveChildFamilyInput } from '@validations/family/remove-child.schema.js';
import type { NextFunction, Request, Response } from 'express';

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const actor = {
      id: req.user.id,
      role: req.user.role,
    };

    const family = await createFamily(req.body, actor);

    return res
      .status(HTTP_STATUS.CREATED)
      .json(
        successResponse(
          SUCCESS_CODES.CREATED,
          'Família criada com sucesso.',
          family,
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function findAll(req: Request, res: Response, next: NextFunction) {
  try {
    const actor = {
      id: req.user.id,
      role: req.user.role,
    };

    const families = await getUserFamilies(actor);

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(
          SUCCESS_CODES.FETCHED,
          'Famílias encontradas com sucesso.',
          families,
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function findById(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const actor = {
      id: req.user.id,
      role: req.user.role,
    };

    const family = await getFamilyById(actor, req.params as FamilyIdParams);

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(
          SUCCESS_CODES.FETCHED,
          'Família encontrada com sucesso.',
          family,
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const actor = {
      id: req.user.id,
      role: req.user.role,
    };

    const familyId = req.params.familyId as string;

    const family = await updateFamily(req.body, familyId, actor);

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(
          SUCCESS_CODES.UPDATED,
          'Família atualizada com sucesso.',
          family,
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    const actor = {
      id: req.user.id,
      role: req.user.role,
    };

    const familyId = req.params.familyId as string;

    await deleteFamily(familyId, actor);

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(SUCCESS_CODES.DELETED, 'Família excluída com sucesso.'),
      );
  } catch (error) {
    next(error);
  }
}

export async function regenerateInviteCode(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const actor = {
      id: req.user.id,
      role: req.user.role,
    };

    const familyId = req.params.familyId as string;

    const family = await regenerateFamilyInviteCode(familyId, actor);

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(
          SUCCESS_CODES.UPDATED,
          'Código de convite regenerado com sucesso.',
          family,
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function updateResponsibleRole(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const actor = {
      id: req.user.id,
      role: req.user.role,
    };

    const familyId = req.params.familyId as string;
    const responsibleId = req.params.responsibleId as string;

    const responsible = await updateResponsibleRoleService(
      familyId,
      responsibleId,
      actor,
      req.body,
    );

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(
          SUCCESS_CODES.UPDATED,
          'Função do responsável atualizada com sucesso.',
          responsible,
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function removeResponsible(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const actor = {
      id: req.user.id,
      role: req.user.role,
    };

    const familyId = req.params.familyId as string;
    const responsibleId = req.params.responsibleId as string;

    await removeResponsibleFromFamily(familyId, responsibleId, actor);

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(
          SUCCESS_CODES.DELETED,
          'Responsável removido da família com sucesso.',
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function addChild(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const actor = {
      id: req.user.id,
      role: req.user.role,
    };

    const familyId = req.params.familyId as string;

    const child = await addChildToFamily(req.body, familyId, actor);

    return res
      .status(HTTP_STATUS.CREATED)
      .json(
        successResponse(
          SUCCESS_CODES.CREATED,
          'Criança adicionada à família com sucesso.',
          child,
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function getChildPoints(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { familyId, childId } = familyChildParamsSchema.parse(req.params);

    const points = await getChildPointsInFamily(familyId, childId, {
      id: req.user.id,
      role: req.user.role,
    });

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(
          SUCCESS_CODES.FETCHED,
          'Saldo de pontos encontrado com sucesso.',
          points,
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function removeChild(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const actor = {
      id: req.user.id,
      role: req.user.role,
    };

    const familyId = req.params.familyId as string;
    const childId = req.params.childId as string;

    const data: RemoveChildFamilyInput = {
      childId,
    };

    await removeChildFromFamily(data, familyId, actor);

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(
          SUCCESS_CODES.DELETED,
          'Criança removida da família com sucesso.',
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function join(req: Request, res: Response, next: NextFunction) {
  try {
    const actor = {
      id: req.user.id,
      role: req.user.role,
    };

    const family = await joinFamilyByInviteCode(req.body, actor);

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(
          SUCCESS_CODES.CREATED,
          'Entrada na família realizada com sucesso.',
          family,
        ),
      );
  } catch (error) {
    next(error);
  }
}

export async function leave(req: Request, res: Response, next: NextFunction) {
  try {
    const actor = {
      id: req.user.id,
      role: req.user.role,
    };

    const familyId = req.params.familyId as string;

    await leaveFamily(familyId, actor);

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(
          SUCCESS_CODES.DELETED,
          'Você saiu da família com sucesso.',
        ),
      );
  } catch (error) {
    next(error);
  }
}
