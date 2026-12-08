import { AUTH_ROLES, type AuthRole } from '@/constants/auth.js';
import { ERROR_CODES } from '@/constants/error-codes.js';
import { HTTP_STATUS } from '@/constants/http-status.js';
import { STORAGE_FOLDERS } from '@/constants/storage.js';
import { AppError } from '@/errors/app-error.js';
import { TaskCompletionStatus, TaskStatus } from '@/generated/prisma/enums.js';
import { findByIdInFamily as findTaskByIdInFamily } from '@/repositories/task.repository.js';
import {
  approveCompletion,
  cancelCompletion,
  findByIdInFamily,
  findManyInFamily,
  rejectCompletion,
  submitCompletion,
  type TaskCompletionData,
} from '@/repositories/taskCompletion.repository.js';
import {
  requireFamilyChild,
  requireFamilyMember,
  requireFamilyResponsible,
} from '@/services/familyAccess.service.js';
import {
  discardFile,
  resolvePhotoUrl,
  saveFile,
  withPhotoUrl,
} from '@/services/file.service.js';
import type { ListTaskCompletionsQuery } from '@/validations/task-completion/list-query.schema.js';
import type { RejectTaskCompletionInput } from '@/validations/task-completion/reject.schema.js';
import { taskCompletionPublicSchema } from '@/validations/task-completion/response.schema.js';

type Actor = {
  id: string;
  role: AuthRole;
};

async function findCompletionOrFail(
  familyId: string,
  completionId: string,
): Promise<TaskCompletionData> {
  const completion = await findByIdInFamily(familyId, completionId);

  if (!completion) {
    throw new AppError(
      HTTP_STATUS.NOT_FOUND,
      ERROR_CODES.RESOURCE_NOT_FOUND,
      'Envio de atividade não encontrado.',
    );
  }

  return completion;
}

async function toTaskCompletionResponse(completion: TaskCompletionData) {
  const { proof, child, reviewedBy, ...rest } = completion;

  const [proofUrl, childWithPhoto, reviewedByWithPhoto] = await Promise.all([
    resolvePhotoUrl(proof),
    withPhotoUrl(child),
    reviewedBy ? withPhotoUrl(reviewedBy) : Promise.resolve(null),
  ]);

  return taskCompletionPublicSchema.parse({
    ...rest,
    proofUrl,
    child: childWithPhoto,
    reviewedBy: reviewedByWithPhoto,
  });
}

export async function createTaskCompletion(
  familyId: string,
  taskId: string,
  childId: string,
  file?: Express.Multer.File,
) {
  await requireFamilyChild(familyId, childId);

  const task = await findTaskByIdInFamily(familyId, taskId);

  if (!task) {
    throw new AppError(
      HTTP_STATUS.NOT_FOUND,
      ERROR_CODES.RESOURCE_NOT_FOUND,
      'Tarefa não encontrada.',
    );
  }

  if (task.status !== TaskStatus.ABERTA) {
    throw new AppError(
      HTTP_STATUS.CONFLICT,
      ERROR_CODES.TASK_NOT_OPEN,
      'Esta tarefa não está aberta para envio.',
    );
  }

  if (task.dueDate !== null && task.dueDate.getTime() < Date.now()) {
    throw new AppError(
      HTTP_STATUS.CONFLICT,
      ERROR_CODES.TASK_EXPIRED,
      'O prazo desta tarefa já expirou.',
    );
  }

  if (task.requiredProof && !file) {
    throw new AppError(
      HTTP_STATUS.BAD_REQUEST,
      ERROR_CODES.TASK_PROOF_REQUIRED,
      'Esta tarefa exige uma foto de comprovação.',
    );
  }

  if (!task.requiredProof && file) {
    throw new AppError(
      HTTP_STATUS.BAD_REQUEST,
      ERROR_CODES.TASK_PROOF_NOT_ALLOWED,
      'Esta tarefa não aceita foto de comprovação.',
    );
  }

  const savedProof = file
    ? await saveFile(file, STORAGE_FOLDERS.TASK_PROOFS)
    : undefined;

  let completion: TaskCompletionData | null;

  try {
    completion = await submitCompletion({
      familyId,
      taskId,
      childId,
      taskTitle: task.title,
      taskPoints: task.points,
      taskCategory: task.category,
      ...(savedProof ? { proofFileId: savedProof.id } : {}),
    });
  } catch (error) {
    if (savedProof) {
      await discardFile(savedProof);
    }

    throw error;
  }

  if (!completion) {
    if (savedProof) {
      await discardFile(savedProof);
    }

    throw new AppError(
      HTTP_STATUS.CONFLICT,
      ERROR_CODES.TASK_NOT_OPEN,
      'Esta tarefa não está aberta para envio.',
    );
  }

  return toTaskCompletionResponse(completion);
}

export async function listTaskCompletions(
  familyId: string,
  actor: Actor,
  filters: ListTaskCompletionsQuery,
) {
  await requireFamilyMember(familyId, actor.id, actor.role);

  const effectiveFilters =
    actor.role === AUTH_ROLES.CHILD
      ? {
          childId: actor.id,
          ...(filters.status ? { status: filters.status } : {}),
        }
      : {
          ...(filters.status ? { status: filters.status } : {}),
          ...(filters.childId ? { childId: filters.childId } : {}),
          ...(filters.taskId ? { taskId: filters.taskId } : {}),
        };

  const completions = await findManyInFamily(familyId, effectiveFilters);

  return Promise.all(completions.map(toTaskCompletionResponse));
}

export async function cancelTaskCompletion(
  familyId: string,
  completionId: string,
  childId: string,
) {
  await requireFamilyChild(familyId, childId);

  const completion = await findCompletionOrFail(familyId, completionId);

  if (completion.childId !== childId) {
    throw new AppError(
      HTTP_STATUS.FORBIDDEN,
      ERROR_CODES.TASK_COMPLETION_NOT_OWNER,
      'Você só pode cancelar os seus próprios envios.',
    );
  }

  if (completion.status !== TaskCompletionStatus.EM_ANALISE) {
    throw new AppError(
      HTTP_STATUS.CONFLICT,
      ERROR_CODES.TASK_COMPLETION_NOT_IN_REVIEW,
      'Apenas envios em análise podem ser cancelados.',
    );
  }

  const cancelled = await cancelCompletion({
    familyId,
    completionId,
    childId,
    taskId: completion.taskId,
  });

  if (!cancelled) {
    throw new AppError(
      HTTP_STATUS.CONFLICT,
      ERROR_CODES.TASK_COMPLETION_NOT_IN_REVIEW,
      'Apenas envios em análise podem ser cancelados.',
    );
  }

  if (completion.proof) {
    await discardFile(completion.proof);
  }
}

export async function approveTaskCompletion(
  familyId: string,
  completionId: string,
  responsibleId: string,
) {
  await requireFamilyResponsible(familyId, responsibleId);

  const completion = await findCompletionOrFail(familyId, completionId);

  if (completion.status !== TaskCompletionStatus.EM_ANALISE) {
    throw new AppError(
      HTTP_STATUS.CONFLICT,
      ERROR_CODES.TASK_COMPLETION_NOT_IN_REVIEW,
      'Apenas envios em análise podem ser revisados.',
    );
  }

  const result = await approveCompletion({
    familyId,
    completionId,
    taskId: completion.taskId,
    childId: completion.childId,
    points: completion.taskPoints,
    reviewedById: responsibleId,
    reviewedAt: new Date(),
  });

  if (result.status === 'NOT_IN_REVIEW') {
    throw new AppError(
      HTTP_STATUS.CONFLICT,
      ERROR_CODES.TASK_COMPLETION_NOT_IN_REVIEW,
      'Apenas envios em análise podem ser revisados.',
    );
  }

  if (result.status === 'CHILD_NOT_IN_FAMILY') {
    throw new AppError(
      HTTP_STATUS.CONFLICT,
      ERROR_CODES.CHILD_NOT_IN_FAMILY,
      'A criança não pertence mais a esta família.',
    );
  }

  return toTaskCompletionResponse(result.completion);
}

export async function rejectTaskCompletion(
  familyId: string,
  completionId: string,
  responsibleId: string,
  data: RejectTaskCompletionInput,
) {
  await requireFamilyResponsible(familyId, responsibleId);

  const completion = await findCompletionOrFail(familyId, completionId);

  if (completion.status !== TaskCompletionStatus.EM_ANALISE) {
    throw new AppError(
      HTTP_STATUS.CONFLICT,
      ERROR_CODES.TASK_COMPLETION_NOT_IN_REVIEW,
      'Apenas envios em análise podem ser revisados.',
    );
  }

  const updated = await rejectCompletion({
    familyId,
    completionId,
    taskId: completion.taskId,
    reviewedById: responsibleId,
    reviewedAt: new Date(),
    rejectionReason: data.rejectionReason ?? null,
  });

  if (!updated) {
    throw new AppError(
      HTTP_STATUS.CONFLICT,
      ERROR_CODES.TASK_COMPLETION_NOT_IN_REVIEW,
      'Apenas envios em análise podem ser revisados.',
    );
  }

  return toTaskCompletionResponse(updated);
}
