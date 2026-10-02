import request from 'supertest';

import app from '../../../src/app.js';
import {
  createAndLoginResponsible,
  createAndLoginChild,
} from '../../utils/test-helpers.js';

describe('Auth - Child', () => {
  it('deve cadastrar uma criança autenticado', async () => {
    const { token } = await createAndLoginResponsible(app, 'auth-child-create');

    const response = await request(app)
      .post('/auth/child/register')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Criança Teste',
        username: 'crianca_register_test',
        birthDate: '2015-05-10',
        recoveryEmail: 'recuperacao.crianca@example.com',
      });

    expect(response.status).toBe(201);
  });

  it('deve rejeitar cadastro de criança sem autenticação', async () => {
    const response = await request(app).post('/auth/child/register').send({
      name: 'Criança Sem Token',
      username: 'criancasemtoken',
      birthDate: '2015-05-10',
      recoveryEmail: 'recuperacao.sem.token@example.com',
    });

    expect(response.status).toBe(401);
  });

  it('deve fazer login de uma criança', async () => {
    const { token } = await createAndLoginChild(app, 'auth-login');
    expect(token).toBeDefined(); // O helper já valida que o status é sucesso para retornar o token
  });

  it('deve rejeitar login de criança com código inválido', async () => {
    const child = await createAndLoginChild(app, 'auth-invalid-code');

    const codigoInvalido =
      child.loginCode[0] === '0'
        ? '1' + child.loginCode.slice(1)
        : '0' + child.loginCode.slice(1);

    const response = await request(app).post('/auth/child/login').send({
      username: child.username,
      loginCode: codigoInvalido,
    });

    expect(response.status).toBe(401);
  });

  it('deve regenerar o código de login da criança', async () => {
    const { token } = await createAndLoginChild(app, 'auth-regen-code');

    const response = await request(app)
      .post('/child/me/login-code/regenerate')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
  });

  it('deve rejeitar regeneração do código sem autenticação', async () => {
    const response = await request(app).post('/child/me/login-code/regenerate');
    expect(response.status).toBe(401);
  });
});
