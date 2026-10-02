import type { Express } from 'express';
import request from 'supertest';

export async function createAndLoginResponsible(
  app: Express,
  emailSuffix = 'test',
) {
  const email = `responsavel.${emailSuffix}@example.com`;
  const password = 'password123';

  const registerResponse = await request(app)
    .post('/auth/responsible/register')
    .send({
      name: `Responsável ${emailSuffix}`,
      email,
      password,
    });

  if (registerResponse.status !== 201) {
    throw new Error(
      `[Helper Error] Falha ao registrar Responsável: ${JSON.stringify(registerResponse.body)}`,
    );
  }

  const loginResponse = await request(app)
    .post('/auth/responsible/login')
    .send({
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

export async function createAndLoginChild(app: Express, childSuffix = 'test') {
  const responsible = await createAndLoginResponsible(
    app,
    `resp-${childSuffix}`,
  );

  const safeSuffix = childSuffix.replace(/-/g, '_');
  const username = `crianca_${safeSuffix}`;

  const childResponse = await request(app)
    .post('/auth/child/register')
    .set('Authorization', `Bearer ${responsible.token}`)
    .send({
      name: `Criança ${childSuffix}`,
      username,
      birthDate: '2015-05-10',
      recoveryEmail: `recuperacao.${childSuffix}@example.com`,
    });

  if (childResponse.status !== 201) {
    throw new Error(
      `[Helper Error] Falha ao registrar Criança: ${JSON.stringify(childResponse.body)}`,
    );
  }

  const loginCode = childResponse.body.data.loginCode;

  const childLoginResponse = await request(app).post('/auth/child/login').send({
    username,
    loginCode,
  });

  return {
    token: childLoginResponse.body.data.accessToken,
    childUser: childResponse.body.data,
    responsibleToken: responsible.token,
    loginCode,
    username,
  };
}
