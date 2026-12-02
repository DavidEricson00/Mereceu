
import type { UploadImage } from '@/types/upload';

type FormValue = string | number | boolean | null | undefined;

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
