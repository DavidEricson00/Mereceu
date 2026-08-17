/**
 * Chaves usadas no armazenamento seguro (SecureStore).
 * Centralizadas aqui para evitar strings mágicas espalhadas pelo app
 * e evitar colisão de chaves entre diferentes tipos de dado.
 */
export const STORAGE_KEYS = {
  ACCESS_TOKEN: 'auth.access_token',
} as const;

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];
