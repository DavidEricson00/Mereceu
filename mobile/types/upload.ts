
export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

export type ImageMimeType =
  (typeof ALLOWED_IMAGE_MIME_TYPES)[number];

export interface UploadImage {
  uri: string;
  name: string;
  type: ImageMimeType;
  size: number;
  file?: File;
}
