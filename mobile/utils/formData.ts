import type { UploadImage } from '@/types/upload';

export function appendImageToFormData(
  formData: FormData,
  fieldName: string,
  image: UploadImage,
) {
  formData.append(
    fieldName,
    {
      uri: image.uri,
      name: image.name,
      type: image.type,
    } as unknown as Blob,
  );
}