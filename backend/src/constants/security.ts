export const BCRYPT_SALT_ROUNDS = process.env.NODE_ENV === 'test' ? 4 : 12;
