export const STORAGE_FOLDERS = {
  RESPONSIBLE_PHOTOS: 'profiles/responsibles',
  CHILD_PHOTOS: 'profiles/children',
  TASK_IMAGES: 'tasks/images',
  REWARD_IMAGES: 'rewards/images',
  TASK_PROOFS: 'tasks/proofs',
} as const;

export type StorageFolder =
  (typeof STORAGE_FOLDERS)[keyof typeof STORAGE_FOLDERS];

export const EXTENSION_BY_MIME_TYPE: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};
