import type { Express } from 'express';
import request from 'supertest';

export async function createAndLoginResponsible(app: Express, emailSuffix = 'test') {
  const email = `responsavel.${emailSuffix}@example.com`;
  const password = 'password123';

  await request(app).post('/auth/responsible/register').send({
    name: `Responsável ${emailSuffix}`,
    email,
    password,
  });

  const loginResponse = await request(app).post('/auth/responsible/login').send({
    email,
    password,
  });

  return {
    token: loginResponse.body.data.accessToken,
    user: loginResponse.body.data.user,
    email,
    password,
  };
}
