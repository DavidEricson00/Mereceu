import { randomInt } from 'node:crypto';

import { INVITE_CODE_LENGTH, VALID_CHARACTERS } from '@/constants/family.js';

export function generateInviteCode(length = INVITE_CODE_LENGTH): string {
  let code = '';

  for (let i = 0; i < length; i++) {
    code += VALID_CHARACTERS[randomInt(VALID_CHARACTERS.length)];
  }

  return code;
}
