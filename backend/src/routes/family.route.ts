import {
  addChild,
  create,
  findAll,
  findById,
  join,
  leave,
  regenerateInviteCode,
  remove,
  removeChild,
  removeResponsible,
  update,
  updateResponsibleRole,
} from '@controllers/family.controller.js';
import { protect } from '@middlewares/protect.middleware.js';
import { validate } from '@middlewares/validate.middleware.js';
import { addChildFamilySchema } from '@validations/family/add-child.schema.js';
import { createFamilySchema } from '@validations/family/create.schema.js';
import { familyChildParamsSchema } from '@validations/family/family-child-params.schema.js';
import { familyIdParamsSchema } from '@validations/family/family-params.schema.js';
import { familyResponsibleParamsSchema } from '@validations/family/family-responsible-params.schema.js';
import { joinFamilySchema } from '@validations/family/join.schema.js';
import { updateRoleSchema } from '@validations/family/update-role.schema.js';
import { updateFamilySchema } from '@validations/family/update.schema.js';
import { Router } from 'express';

const router = Router();

// Entrada na família
router.post(
  '/join',
  ...protect('RESPONSIBLE', 'CHILD'),
  validate(joinFamilySchema),
  join,
);

// Criação e consulta

router.post(
  '/',
  ...protect('RESPONSIBLE'),
  validate(createFamilySchema),
  create,
);

router.get(
  '/',
  ...protect('RESPONSIBLE', 'CHILD'),
  findAll,
);

router.get(
  '/:familyId',
  ...protect('RESPONSIBLE', 'CHILD'),
  validate(familyIdParamsSchema),
  findById,
);

// Atualização e exclusão da família

router.patch(
  '/:familyId',
  ...protect('RESPONSIBLE'),
  validate(familyIdParamsSchema),
  validate(updateFamilySchema),
  update,
);

router.delete(
  '/:familyId',
  ...protect('RESPONSIBLE'),
  validate(familyIdParamsSchema),
  remove,
);

// Código de convite

router.post(
  '/:familyId/invite-code/regenerate',
  ...protect('RESPONSIBLE'),
  validate(familyIdParamsSchema),
  regenerateInviteCode,
);

// Entrada e saída da família

router.delete(
  '/:familyId/membership',
  ...protect('RESPONSIBLE', 'CHILD'),
  validate(familyIdParamsSchema),
  leave,
);

// Gerenciamento de responsáveis

router.patch(
  '/:familyId/responsibles/:responsibleId/role',
  ...protect('RESPONSIBLE'),
  validate(familyResponsibleParamsSchema),
  validate(updateRoleSchema),
  updateResponsibleRole,
);

router.delete(
  '/:familyId/responsibles/:responsibleId',
  ...protect('RESPONSIBLE'),
  validate(familyResponsibleParamsSchema),
  removeResponsible,
);

// Gerenciamento de crianças

router.post(
  '/:familyId/children',
  ...protect('RESPONSIBLE'),
  validate(familyIdParamsSchema),
  validate(addChildFamilySchema),
  addChild,
);

router.delete(
  '/:familyId/children/:childId',
  ...protect('RESPONSIBLE'),
  validate(familyChildParamsSchema),
  removeChild,
);

export default router;
