export const SUCCESS_CODES = {
  CREATED: 'CREATED',
  UPDATED: 'UPDATED',
  DELETED: 'DELETED',
  FETCHED: 'FETCHED',
} as const;

export type SuccessCode =
  (typeof SUCCESS_CODES)[keyof typeof SUCCESS_CODES];
