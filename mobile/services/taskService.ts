
import { apiClient } from '@/api/client';
import type { ApiSuccessBody } from '@/api/types';
import { parseResponse, validateInput } from '@/api/validate';
import { ERROR_CODES } from '@/constants/error-codes';
import { ApiError } from '@/errors/ApiError';
import { z } from 'zod';

import {
  createTaskSchema,
  type CreateTaskInput,
} from '@/schemas/task/create-task.schema';

import {
  updateTaskSchema,
  type UpdateTaskInput,
} from '@/schemas/task/update-task.schema';

import {
  taskResponseSchema,
  type TaskResponse,
} from '@/schemas/task/task-response.schema';

import type {
  TaskCategory,
  TaskStatus,
} from '@/schemas/task/task-enums.schema';

import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_SIZE,
  type UploadImage,
} from '@/types/upload';

import {
  appendFormFields,
  appendImageToFormData,
} from '@/utils/formData';

function tasksEndpoint(familyId: string): string {
  return `/family/${familyId}/tasks`;
}

function taskEndpoint(
  familyId: string,
  taskId: string,
): string {
  return `${tasksEndpoint(familyId)}/${taskId}`;
}

function invalidInput(message: string): ApiError {
  return new ApiError(
    ERROR_CODES.VALIDATION_ERROR,
    message,
    0,
    null,
  );
}

function validateImage(image: UploadImage): void {
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(image.type)) {
    throw invalidInput(
      'Formato inválido. Utilize JPEG, PNG ou WebP.',
    );
  }

  if (
    !Number.isFinite(image.size) ||
    image.size <= 0
  ) {
    throw invalidInput(
      'Não foi possível verificar o tamanho da imagem.',
    );
  }

  if (image.size > MAX_IMAGE_SIZE) {
    throw invalidInput(
      'A imagem deve possuir no máximo 5 MB.',
    );
  }
}

function buildTaskPayload(
  fields: CreateTaskInput | UpdateTaskInput,
  image?: UploadImage,
): CreateTaskInput | UpdateTaskInput | FormData {
  if (!image) {
    return fields;
  }

  validateImage(image);

  const formData = new FormData();

  appendFormFields(formData, { ...fields });

  appendImageToFormData(
    formData,
    'image',
    image,
  );

  return formData;
}

export interface GetTasksFilters {
  status?: TaskStatus;
  category?: TaskCategory;
}

export async function getTasks(
  familyId: string,
  filters?: TaskStatus | GetTasksFilters,
): Promise<TaskResponse[]> {
  const normalizedFilters: GetTasksFilters =
    typeof filters === 'string' ? { status: filters } : (filters ?? {});

  const params: Record<string, string> = {};

  if (normalizedFilters.status) {
    params.status = normalizedFilters.status;
  }

  if (normalizedFilters.category) {
    params.category = normalizedFilters.category;
  }

  const { data } = await apiClient.get<
    ApiSuccessBody<unknown>
  >(
    tasksEndpoint(familyId),
    {
      params: Object.keys(params).length > 0 ? params : undefined,
    },
  );

  return parseResponse(
    z.array(taskResponseSchema),
    data.data,
  );
}

export async function getTaskById(
  familyId: string,
  taskId: string,
): Promise<TaskResponse> {
  const { data } = await apiClient.get<
    ApiSuccessBody<unknown>
  >(
    taskEndpoint(familyId, taskId),
  );

  return parseResponse(
    taskResponseSchema,
    data.data,
  );
}

export async function createTask(
  familyId: string,
  input: CreateTaskInput,
  image?: UploadImage,
): Promise<TaskResponse> {
  const fields = validateInput(
    createTaskSchema,
    input,
  );

  const payload = buildTaskPayload(
    fields,
    image,
  );

  const { data } = await apiClient.post<
    ApiSuccessBody<unknown>
  >(
    tasksEndpoint(familyId),
    payload,
  );

  return parseResponse(
    taskResponseSchema,
    data.data,
  );
}

export async function updateTask(
  familyId: string,
  taskId: string,
  input: UpdateTaskInput,
  image?: UploadImage,
): Promise<TaskResponse> {
  const fields = validateInput(
    updateTaskSchema,
    input,
  );

  const hasChanges = Object.values(fields).some(
    (value) => value !== undefined,
  );

  if (!hasChanges && !image) {
    throw invalidInput(
      'Altere pelo menos um campo ou a imagem.',
    );
  }

  if (image && fields.removeImage === true) {
    throw invalidInput(
      'Não é possível trocar e remover a imagem ao mesmo tempo.',
    );
  }

  const payload = buildTaskPayload(
    fields,
    image,
  );

  const { data } = await apiClient.patch<
    ApiSuccessBody<unknown>
  >(
    taskEndpoint(familyId, taskId),
    payload,
  );

  return parseResponse(
    taskResponseSchema,
    data.data,
  );
}

export async function reopenTask(
  familyId: string,
  taskId: string,
): Promise<TaskResponse> {
  const { data } = await apiClient.post<ApiSuccessBody<unknown>>(
    `${taskEndpoint(familyId, taskId)}/reopen`,
  );

  return parseResponse(taskResponseSchema, data.data);
}

export async function deleteTask(
  familyId: string,
  taskId: string,
): Promise<void> {
  await apiClient.delete(
    taskEndpoint(familyId, taskId),
  );
}
