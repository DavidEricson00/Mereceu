import {
  create,
  findByIdInFamily,
  findManyInFamily,
  remove,
  reopenIfClosed,
  update,
  type CreateTaskData,
  type Task,
  type UpdateTaskData,
} from '../repositories/task.repository.js';

import { AUTH_ROLES, type AuthRole } from '@/constants/auth.js';
import { ERROR_CODES } from '@/constants/error-codes.js';
import { HTTP_STATUS } from '@/constants/http-status.js';
import { STORAGE_FOLDERS } from '@/constants/storage.js';
import { AppError } from '@/errors/app-error.js';
import { TaskStatus } from '@/generated/prisma/enums.js';
import {
  requireFamilyMember,
  requireFamilyResponsible,
} from '@/services/familyAccess.service.js';
import {
  discardFile,
  resolvePhotoUrl,
  saveFile,
} from '@/services/file.service.js';
import { removeUndefined } from '@/utils/remove-undefined.js';
import type { ListTasksQuery } from '@/validations/task/list-query.schema.js';
import { taskPublicSchema } from '@/validations/task/response.schema.js';

type Actor = { id: string; role: AuthRole };

type CreateTaskPayload = Omit<CreateTaskData, 'familyId' | 'imageFileId'>;

type UpdateTaskPayload = Omit<UpdateTaskData, 'imageFileId'> & {
  removeImage?: boolean;
};

async function findTaskOrFail(familyId: string, taskId: string): Promise<Task> {
  const task = await findByIdInFamily(familyId, taskId);

  if (!task) {
    throw new AppError(
      HTTP_STATUS.NOT_FOUND,
      ERROR_CODES.NOT_FOUND,
      'Tarefa não encontrada.',
    );
  }

  return task;
}

async function toTaskResponse(task: Task) {
  const { image, ...rest } = task;

  return taskPublicSchema.parse({
    ...rest,
    imageUrl: await resolvePhotoUrl(image ?? null),
  });
}

export async function listTasks(
  familyId: string,
  actor: Actor,
  filters: ListTasksQuery,
) {
  await requireFamilyMember(familyId, actor.id, actor.role);

  const effectiveStatus =
    filters.status ??
    (actor.role === AUTH_ROLES.CHILD ? TaskStatus.ABERTA : undefined);

  const tasks = await findManyInFamily(familyId, {
    ...(effectiveStatus ? { status: effectiveStatus } : {}),
    ...(filters.category ? { category: filters.category } : {}),
  });

  return Promise.all(tasks.map(toTaskResponse));
}

export async function getTask(familyId: string, taskId: string, actor: Actor) {
  await requireFamilyMember(familyId, actor.id, actor.role);

  const task = await findTaskOrFail(familyId, taskId);

  return toTaskResponse(task);
}

export async function createTask(
  familyId: string,
  responsibleId: string,
  data: CreateTaskPayload,
  file?: Express.Multer.File,
) {
  await requireFamilyResponsible(familyId, responsibleId);

  const newImage = file
    ? await saveFile(file, STORAGE_FOLDERS.TASK_IMAGES)
    : undefined;

  let createdTask: Task;

  try {
    createdTask = await create({
      ...data,
      familyId,
      ...(newImage ? { imageFileId: newImage.id } : {}),
    });
  } catch (error) {
    if (newImage) {
      await discardFile(newImage);
    }

    throw error;
  }

  return toTaskResponse(createdTask);
}

export async function updateTask(
  familyId: string,
  taskId: string,
  responsibleId: string,
  data: UpdateTaskPayload,
  file?: Express.Multer.File,
) {
  await requireFamilyResponsible(familyId, responsibleId);

  const currentTask = await findTaskOrFail(familyId, taskId);

  if (currentTask.status === TaskStatus.EM_ANALISE) {
    throw new AppError(
      HTTP_STATUS.CONFLICT,
      ERROR_CODES.TASK_IN_REVIEW_NOT_EDITABLE,
      'Não é possível editar uma tarefa que está em análise.',
    );
  }

  if (currentTask.status === TaskStatus.FECHADA) {
    throw new AppError(
      HTTP_STATUS.CONFLICT,
      ERROR_CODES.TASK_CLOSED_NOT_EDITABLE,
      'Não é possível editar uma tarefa que já foi fechada.',
    );
  }

  const { removeImage, ...fields } = data;

  const hasFields = Object.values(fields).some((value) => value !== undefined);

  if (!hasFields && removeImage === undefined && !file) {
    throw new AppError(
      HTTP_STATUS.BAD_REQUEST,
      ERROR_CODES.INVALID_INPUT,
      'Informe pelo menos um campo ou uma imagem para atualizar.',
    );
  }

  if (file && removeImage === true) {
    throw new AppError(
      HTTP_STATUS.BAD_REQUEST,
      ERROR_CODES.INVALID_INPUT,
      'Não é possível enviar uma imagem e removê-la na mesma requisição.',
    );
  }

  const newImage = file
    ? await saveFile(file, STORAGE_FOLDERS.TASK_IMAGES)
    : undefined;

  const imageChange = newImage
    ? { imageFileId: newImage.id }
    : removeImage === true
      ? { imageFileId: null }
      : {};

  let updatedTask: Task;

  try {
    updatedTask = await update(familyId, taskId, {
      ...removeUndefined(fields),
      ...imageChange,
    });
  } catch (error) {
    if (newImage) {
      await discardFile(newImage);
    }

    throw error;
  }

  const imageWasChanged = newImage !== undefined || removeImage === true;

  if (imageWasChanged && currentTask.image) {
    await discardFile(currentTask.image);
  }

  return toTaskResponse(updatedTask);
}

export async function reopenTask(
  familyId: string,
  taskId: string,
  responsibleId: string,
) {
  await requireFamilyResponsible(familyId, responsibleId);

  const reopened = await reopenIfClosed(familyId, taskId);

  if (!reopened) {
    const existing = await findByIdInFamily(familyId, taskId);

    if (!existing) {
      throw new AppError(
        HTTP_STATUS.NOT_FOUND,
        ERROR_CODES.NOT_FOUND,
        'Tarefa não encontrada.',
      );
    }

    throw new AppError(
      HTTP_STATUS.CONFLICT,
      ERROR_CODES.TASK_NOT_CLOSED,
      'Apenas tarefas concluídas podem ser reabertas.',
    );
  }

  return toTaskResponse(reopened);
}

export async function deleteTask(
  familyId: string,
  taskId: string,
  responsibleId: string,
) {
  await requireFamilyResponsible(familyId, responsibleId);

  const currentTask = await findTaskOrFail(familyId, taskId);

  if (currentTask.status === TaskStatus.EM_ANALISE) {
    throw new AppError(
      HTTP_STATUS.CONFLICT,
      ERROR_CODES.TASK_IN_REVIEW_NOT_DELETABLE,
      'Não é possível excluir uma tarefa que está em análise.',
    );
  }

  await remove(familyId, taskId);

  if (currentTask.image) {
    await discardFile(currentTask.image);
  }
}
