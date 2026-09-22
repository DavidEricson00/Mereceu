import { randomInt } from 'node:crypto';

import { LOGIN_CODE_LENGTH, VALID_CHARACTERS } from '@constants/auth.js';

export function generateLoginCode(length = LOGIN_CODE_LENGTH): string {
  let code = '';

  for (let i = 0; i < length; i++) {
    code += VALID_CHARACTERS[randomInt(VALID_CHARACTERS.length)];
  }

  return code;
}
