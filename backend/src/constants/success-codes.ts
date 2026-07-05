export const SUCCESS_CODES = {
  CREATED: 'CREATED',
  UPDATED: 'UPDATED',
  DELETED: 'DELETED',
  FETCHED: 'FETCHED',
  HEALTH_CHECK_OK: 'HEALTH_CHECK_OK',
} as const;

export type SuccessCode =
  (typeof SUCCESS_CODES)[keyof typeof SUCCESS_CODES];
