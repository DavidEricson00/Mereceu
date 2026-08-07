import { randomInt } from 'node:crypto';

const CARACTERES_VALIDOS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateLoginCode(length = 8): string {
  let code = '';

  for (let i = 0; i < length; i++) {
    const index = randomInt(CARACTERES_VALIDOS.length);
    code += CARACTERES_VALIDOS[index];
  }

  return code;
}
