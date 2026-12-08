
import { ERROR_CODES } from '@/constants/error-codes';
import { ApiError } from '@/errors/ApiError';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_SIZE,
  type UploadImage,
} from '@/types/upload';

type FormValue = string | number | boolean | null | undefined;

export function validateUploadImage(
  image: UploadImage,
  label = 'imagem',
): void {
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(image.type)) {
    throw new ApiError(
      ERROR_CODES.VALIDATION_ERROR,
      'Formato inválido. Utilize JPEG, PNG ou WebP.',
      0,
      null,
    );
  }

  if (!Number.isFinite(image.size) || image.size <= 0) {
    throw new ApiError(
      ERROR_CODES.VALIDATION_ERROR,
      `Não foi possível verificar o tamanho da ${label}.`,
      0,
      null,
    );
  }

  if (image.size > MAX_IMAGE_SIZE) {
    throw new ApiError(
      ERROR_CODES.VALIDATION_ERROR,
      `A ${label} deve possuir no máximo 5 MB.`,
      0,
      null,
    );
  }
}

export function appendFormFields(
  formData: FormData,
  fields: Record<string, FormValue>,
): void {
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined) {
      continue;
    }

    formData.append(
      key,
      value === null ? '' : String(value),
    );
  }
}

export function appendImageToFormData(
  formData: FormData,
  fieldName: string,
  image: UploadImage,
): void {
  if (image.file) {
    formData.append(fieldName, image.file, image.name);
    return;
  }

  const nativeFile = {
    uri: image.uri,
    name: image.name,
    type: image.type,
  };

  formData.append(
    fieldName,
    nativeFile as unknown as Blob,
  );
}

export function buildImageMultipartPayload<T extends Record<string, FormValue>>(
  fields: T,
  fieldName: string,
  image?: UploadImage,
  label = 'imagem',
): T | FormData {
  if (!image) {
    return fields;
  }

  validateUploadImage(image, label);

  const formData = new FormData();
  appendFormFields(formData, fields);
  appendImageToFormData(formData, fieldName, image);

  return formData;
}
