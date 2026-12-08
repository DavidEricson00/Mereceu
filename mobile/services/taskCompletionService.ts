import { apiClient } from '@/api/client';
import type { ApiSuccessBody } from '@/api/types';
import { parseResponse, validateInput } from '@/api/validate';

import { ERROR_CODES } from '@/constants/error-codes';
import { ApiError } from '@/errors/ApiError';

import {
  taskCompletionQuerySchema,
  type TaskCompletionQuery,
} from '@/schemas/task-completion/task-completion-query.schema';

import {
  taskCompletionResponseSchema,
  taskCompletionListResponseSchema,
  type TaskCompletionResponse,
} from '@/schemas/task-completion/task-completion-response.schema';

import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_SIZE,
  type UploadImage,
} from '@/types/upload';

import {
  appendImageToFormData,
} from '@/utils/formData';

function completionsEndpoint(
  familyId: string,
): string {
  return `/family/${familyId}/completions`;
}

function completionEndpoint(
  familyId: string,
  completionId: string,
): string {
  return `${completionsEndpoint(familyId)}/${completionId}`;
}

function submitEndpoint(
  familyId: string,
  taskId: string,
): string {
  return `/family/${familyId}/tasks/${taskId}/completions`;
}

function invalidInput(message: string): ApiError {
  return new ApiError(
    ERROR_CODES.VALIDATION_ERROR,
    message,
    0,
    null,
  );
}

function validateProof(image: UploadImage): void {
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
      'Não foi possível verificar o tamanho da comprovação.',
    );
  }

  if (image.size > MAX_IMAGE_SIZE) {
    throw invalidInput(
      'A comprovação deve possuir no máximo 5 MB.',
    );
  }
}

export async function getTaskCompletions(
  familyId: string,
  filters: TaskCompletionQuery = {},
): Promise<TaskCompletionResponse[]> {
  const params = validateInput(
    taskCompletionQuerySchema,
    filters,
  );

  const { data } = await apiClient.get<
    ApiSuccessBody<unknown>
  >(
    completionsEndpoint(familyId),
    { params },
  );

  const completions = parseResponse(
    taskCompletionListResponseSchema,
    data.data,
  );

  return completions.filter((completion) => {
    if (
      params.status &&
      completion.status !== params.status
    ) {
      return false;
    }

    if (
      params.childId &&
      completion.childId !== params.childId
    ) {
      return false;
    }

    if (
      params.taskId &&
      completion.taskId !== params.taskId
    ) {
      return false;
    }

    return true;
  });
}

export async function submitTaskCompletion(
  familyId: string,
  taskId: string,
  requiredProof: boolean,
  proof?: UploadImage,
): Promise<TaskCompletionResponse> {
  if (requiredProof && !proof) {
    throw invalidInput(
      'Selecione uma foto para comprovar a conclusão.',
    );
  }

  if (!requiredProof && proof) {
    throw invalidInput(
      'Esta tarefa não permite o envio de comprovação.',
    );
  }

  let payload: FormData | undefined;

  if (proof) {
    validateProof(proof);

    payload = new FormData();

    appendImageToFormData(
      payload,
      'proof',
      proof,
    );
  }

  const { data } = await apiClient.post<
    ApiSuccessBody<unknown>
  >(
    submitEndpoint(familyId, taskId),
    payload,
  );

  return parseResponse(
    taskCompletionResponseSchema,
    data.data,
  );
}

export async function approveTaskCompletion(
  familyId: string,
  completionId: string,
): Promise<TaskCompletionResponse> {
  const { data } = await apiClient.patch<
    ApiSuccessBody<unknown>
  >(
    `${completionEndpoint(familyId, completionId)}/approve`,
  );

  return parseResponse(
    taskCompletionResponseSchema,
    data.data,
  );
}

export async function rejectTaskCompletion(
  familyId: string,
  completionId: string,
  rejectionReason?: string | null,
): Promise<TaskCompletionResponse> {
  const trimmedReason =
    typeof rejectionReason === 'string' ? rejectionReason.trim() : rejectionReason;

  const body =
    trimmedReason === undefined
      ? {}
      : { rejectionReason: trimmedReason === '' ? null : trimmedReason };

  const { data } = await apiClient.patch<
    ApiSuccessBody<unknown>
  >(
    `${completionEndpoint(familyId, completionId)}/reject`,
    body,
  );

  return parseResponse(
    taskCompletionResponseSchema,
    data.data,
  );
}

export async function cancelTaskCompletion(
  familyId: string,
  completionId: string,
): Promise<void> {
  await apiClient.delete(
    completionEndpoint(familyId, completionId),
  );
}

export async function refreshCompletionProofUrl(
  familyId: string,
  completionId: string,
  taskId?: string,
): Promise<string | null> {
  const completions = await getTaskCompletions(
    familyId,
    taskId ? { taskId } : {},
  );

  const completion = completions.find(
    (item) => item.id === completionId,
  );

  return completion?.proofUrl ?? null;
}