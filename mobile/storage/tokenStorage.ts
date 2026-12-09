import { STORAGE_KEYS } from '@/constants/storage-keys';
import { secureStorage } from './secureStorage';

let cachedToken: string | null | undefined = undefined;

export const tokenStorage = {
  async getToken(): Promise<string | null> {
    if (cachedToken !== undefined) {
      return cachedToken;
    }
    const token = await secureStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
    cachedToken = token;
    return token;
  },

  async setToken(token: string): Promise<void> {
    cachedToken = token;
    const ok = await secureStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, token);
    if (!ok) {
      throw new Error('Não foi possível salvar a sessão no dispositivo.');
    }
  },

  async clearToken(): Promise<void> {
    cachedToken = null;
    await secureStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
  },

  getCachedToken(): string | null | undefined {
    return cachedToken;
  },
};
