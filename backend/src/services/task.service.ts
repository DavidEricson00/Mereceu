import {
  create,
  findById,
  libraryImageExists,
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

type UpdateTaskPayload = Omit<UpdateTaskData, 'imageFileId'> & {
  removeImage?: boolean;
};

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

async function requireLibraryImage(id: string) {
  if (!(await libraryImageExists(id))) {
    throw new AppError(
      HTTP_STATUS.BAD_REQUEST,
      ERROR_CODES.INVALID_INPUT,
      'Imagem da biblioteca não encontrada.',
    );
  }
}

async function withImageUrls(task: Task) {
  const { image, libraryImage, ...rest } = task;

  return taskPublicSchema.parse({
    ...rest,
    imageUrl: await resolvePhotoUrl(image ?? libraryImage?.file ?? null),
    libraryImage: libraryImage
      ? { id: libraryImage.id, name: libraryImage.name }
      : null,
  });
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

  if (data.libraryImageId) {
    await requireLibraryImage(data.libraryImageId);
  }

  const newImage = file
    ? await saveFile(file, STORAGE_FOLDERS.TASK_IMAGES)
    : undefined;

  let createdTask: Task;

  try {
    createdTask = await create({
      ...data,
      ...(newImage ? { imageFileId: newImage.id } : {}),
    });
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
  data: UpdateTaskPayload,
  file?: Express.Multer.File,
) {
  const currentTask = await findTaskOrFail(id);

  await requireFamilyResponsible(currentTask.familyId, responsibleId);

  const { removeImage, ...fields } = data;

  const hasFields = Object.values(fields).some((value) => value !== undefined);

  if (!hasFields && removeImage === undefined && !file) {
    throw new AppError(
      HTTP_STATUS.BAD_REQUEST,
      ERROR_CODES.INVALID_INPUT,
      'Informe pelo menos um campo ou uma imagem para atualizar.',
    );
  }

  if (file && fields.libraryImageId) {
    throw new AppError(
      HTTP_STATUS.BAD_REQUEST,
      ERROR_CODES.INVALID_INPUT,
      'Envie uma imagem ou escolha uma da biblioteca, não ambas.',
    );
  }

  if (removeImage === true && (file || fields.libraryImageId)) {
    throw new AppError(
      HTTP_STATUS.BAD_REQUEST,
      ERROR_CODES.INVALID_INPUT,
      'Não é possível enviar ou escolher uma imagem e removê-la na mesma requisição.',
    );
  }

  if (fields.libraryImageId) {
    await requireLibraryImage(fields.libraryImageId);
  }

  const newImage = file
    ? await saveFile(file, STORAGE_FOLDERS.TASK_IMAGES)
    : undefined;

  const switchesToLibrary = !newImage && Boolean(fields.libraryImageId);

  const imageChange = newImage
    ? { imageFileId: newImage.id, libraryImageId: null }
    : switchesToLibrary
      ? { imageFileId: null }
      : removeImage === true
        ? { imageFileId: null, libraryImageId: null }
        : {};

  let updatedTask: Task;

  try {
    updatedTask = await update(id, {
      ...removeUndefined(fields),
      ...imageChange,
    });
  } catch (error) {
    if (newImage) {
      await discardFile(newImage);
    }

    throw error;
  }

  const imageWasChanged =
    newImage !== undefined || switchesToLibrary || removeImage === true;

  if (imageWasChanged && currentTask.image) {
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
