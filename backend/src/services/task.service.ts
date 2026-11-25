import {
  create,
  findByIdInFamily,
  remove,
  update,
  type CreateTaskData,
  type Task,
  type UpdateTaskData,
} from '../repositories/task.repository.js';

import type { AuthRole } from '@/constants/auth.js';
import { ERROR_CODES } from '@/constants/error-codes.js';
import { HTTP_STATUS } from '@/constants/http-status.js';
import { STORAGE_FOLDERS } from '@/constants/storage.js';
import { AppError } from '@/errors/app-error.js';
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

export async function deleteTask(
  familyId: string,
  taskId: string,
  responsibleId: string,
) {
  await requireFamilyResponsible(familyId, responsibleId);

  const currentTask = await findTaskOrFail(familyId, taskId);

  await remove(familyId, taskId);

  if (currentTask.image) {
    await discardFile(currentTask.image);
  }
}
