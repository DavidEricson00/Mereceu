import {
  create,
  findById,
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

type Actor = { id: string; role: AuthRole };

async function findTaskOrFail(id: string): Promise<Task> {
  const task = await findById(id);

  if (!task) {
    throw new AppError(
      HTTP_STATUS.NOT_FOUND,
      ERROR_CODES.NOT_FOUND,
      'Tarefa não encontrada.',
    );
  }

  return task;
}

async function withImageUrls(task: Task) {
  const { image, libraryImage, ...rest } = task;

  return {
    ...rest,
    imageUrl: await resolvePhotoUrl(image ?? libraryImage?.file ?? null),
    libraryImage: libraryImage
      ? { id: libraryImage.id, name: libraryImage.name }
      : null,
  };
}

export async function getTaskById(actor: Actor, id: string) {
  const task = await findTaskOrFail(id);

  await requireFamilyMember(task.familyId, actor.id, actor.role);

  return withImageUrls(task);
}

export async function createTask(
  responsibleId: string,
  data: Omit<CreateTaskData, 'imageFileId'>,
  file?: Express.Multer.File,
) {
  await requireFamilyResponsible(data.familyId, responsibleId);

  if (file && data.libraryImageId) {
    throw new AppError(
      HTTP_STATUS.BAD_REQUEST,
      ERROR_CODES.INVALID_INPUT,
      'Envie uma imagem ou escolha uma da biblioteca, não ambas.',
    );
  }

  const newImage = file
    ? await saveFile(file, STORAGE_FOLDERS.TASK_IMAGES)
    : undefined;

  let createdTask: Task;

  try {
    createdTask = await create({
      ...removeUndefined(data),
      ...(newImage ? { imageFileId: newImage.id } : {}),
    } as CreateTaskData);
  } catch (error) {
    if (newImage) {
      await discardFile(newImage);
    }

    throw error;
  }

  return withImageUrls(createdTask);
}

export async function updateTask(
  responsibleId: string,
  id: string,
  data: Omit<UpdateTaskData, 'imageFileId'>,
  file?: Express.Multer.File,
) {
  const currentTask = await findTaskOrFail(id);

  await requireFamilyResponsible(currentTask.familyId, responsibleId);

  if (Object.keys(data).length === 0 && !file) {
    throw new AppError(
      HTTP_STATUS.BAD_REQUEST,
      ERROR_CODES.INVALID_INPUT,
      'Informe pelo menos um campo ou uma imagem para atualizar.',
    );
  }

  if (file && data.libraryImageId) {
    throw new AppError(
      HTTP_STATUS.BAD_REQUEST,
      ERROR_CODES.INVALID_INPUT,
      'Envie uma imagem ou escolha uma da biblioteca, não ambas.',
    );
  }

  const newImage = file
    ? await saveFile(file, STORAGE_FOLDERS.TASK_IMAGES)
    : undefined;

  const switchesToLibrary = !newImage && Boolean(data.libraryImageId);

  let updatedTask: Task;

  try {
    updatedTask = await update(id, {
      ...removeUndefined(data),
      ...(newImage ? { imageFileId: newImage.id, libraryImageId: null } : {}),
      ...(switchesToLibrary ? { imageFileId: null } : {}),
    });
  } catch (error) {
    if (newImage) {
      await discardFile(newImage);
    }

    throw error;
  }

  if ((newImage || switchesToLibrary) && currentTask.image) {
    await discardFile(currentTask.image);
  }

  return withImageUrls(updatedTask);
}

export async function deleteTask(responsibleId: string, id: string) {
  const currentTask = await findTaskOrFail(id);

  await requireFamilyResponsible(currentTask.familyId, responsibleId);

  await remove(id);

  if (currentTask.image) {
    await discardFile(currentTask.image);
  }
}
