import type { AuthRole } from '@constants/auth.js';

import { authenticate } from './auth.middleware.js';
import { authorize } from './authorize.middleware.js';

/**
 * Protege uma rota exigindo autenticação e, opcionalmente, um ou mais roles específicos.
 * Uso: router.post('/rota', ...protect('RESPONSIBLE'), handler)
 * Sem roles: apenas exige estar autenticado, qualquer role.
 */
export function protect(...allowedRoles: AuthRole[]) {
  return allowedRoles.length > 0
    ? [authenticate, authorize(...allowedRoles)]
    : [authenticate];
}
