// =============================================================
// services/authService.ts
// Funções de autenticação — prontas para conectar ao backend
// =============================================================

export interface LoginPayload {
  email: string;
  password: string;
}

export interface FamilyLoginPayload {
  username: string;
  code: string;
}

export interface AuthResponse {
  token: string;
  user: {
    id: string;
    name: string;
    role: 'parent' | 'child';
  };
}

// Login do pai com e-mail e senha
export async function loginWithEmail(payload: LoginPayload): Promise<AuthResponse> {
  // TODO: trocar pela URL real quando o backend estiver pronto
  // const response = await fetch('https://sua-api.com/auth/login', {
  //   method: 'POST',
  //   headers: { 'Content-Type': 'application/json' },
  //   body: JSON.stringify(payload),
  // });
  // return response.json();

  console.log('[authService] loginWithEmail:', payload);
  return Promise.resolve({
    token: 'mock-token-pai',
    user: { id: '1', name: 'Pai Teste', role: 'parent' },
  });
}

// Login do filho com nome de usuário + código familiar
export async function loginWithFamilyCode(payload: FamilyLoginPayload): Promise<AuthResponse> {
  // TODO: trocar pela URL real quando o backend estiver pronto
  // const response = await fetch('https://sua-api.com/auth/family-login', {
  //   method: 'POST',
  //   headers: { 'Content-Type': 'application/json' },
  //   body: JSON.stringify(payload),
  // });
  // return response.json();

  console.log('[authService] loginWithFamilyCode:', payload);
  return Promise.resolve({
    token: 'mock-token-filho',
    user: { id: '2', name: payload.username, role: 'child' },
  });
}

// Login com Google (OAuth) — integrar SDK futuramente
export async function loginWithGoogle(): Promise<AuthResponse> {
  console.log('[authService] loginWithGoogle');
  return Promise.resolve({
    token: 'mock-token-google',
    user: { id: '3', name: 'Usuário Google', role: 'parent' },
  });
}

// Login com Apple (OAuth) — integrar SDK futuramente
export async function loginWithApple(): Promise<AuthResponse> {
  console.log('[authService] loginWithApple');
  return Promise.resolve({
    token: 'mock-token-apple',
    user: { id: '4', name: 'Usuário Apple', role: 'parent' },
  });
}
