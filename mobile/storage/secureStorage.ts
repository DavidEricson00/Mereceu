import * as SecureStore from 'expo-secure-store';

/**
 * Wrapper de baixo nível sobre o expo-secure-store.
 * Não lança exceção: falhas de leitura/escrita retornam null/false e são logadas,
 * para que uma falha de storage nunca derrube a tela sem tratamento.
 * Não use isso diretamente para o token — use `tokenStorage`.
 */
export const secureStorage = {
  async getItem(key: string): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(key);
    } catch (error) {
      console.error(`[secureStorage] Falha ao ler "${key}"`, error);
      return null;
    }
  },

  async setItem(key: string, value: string): Promise<boolean> {
    try {
      await SecureStore.setItemAsync(key, value);
      return true;
    } catch (error) {
      console.error(`[secureStorage] Falha ao salvar "${key}"`, error);
      return false;
    }
  },

  async removeItem(key: string): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(key);
    } catch (error) {
      console.error(`[secureStorage] Falha ao remover "${key}"`, error);
    }
  },
};
