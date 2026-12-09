import type { AuthRole } from '@constants/auth.js';

declare global {
  namespace Express {
    interface Request {
      user: {
        id: string;
        role: AuthRole;
      };
    }
  }
}

export {};
