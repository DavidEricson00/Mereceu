import request from 'supertest';

import app from '../../../src/app.js';

describe('Auth - Responsible', () => {
  it('deve cadastrar um responsável', async () => {
    const response = await request(app)
      .post('/auth/responsible/register')
      .send({
        name: 'Responsável Teste',
        email: 'responsavel.teste1@example.com',
        password: '123456',
      });

    expect(response.status).toBe(201);
    expect(response.body).not.toHaveProperty('password');
  });

  it('deve impedir cadastro com email duplicado', async () => {
    const email = 'duplicado@example.com';

    await request(app).post('/auth/responsible/register').send({
      name: 'Responsável 1',
      email,
      password: '123456',
    });

    const response = await request(app)
      .post('/auth/responsible/register')
      .send({
        name: 'Responsável 2',
        email,
        password: '123456',
      });

    expect(response.status).toBe(409);
  });

  it('deve rejeitar cadastro com dados inválidos', async () => {
    const response = await request(app)
      .post('/auth/responsible/register')
      .send({
        name: '',
        email: 'email-invalido',
        password: '',
      });

    expect(response.status).toBe(400);
  });

  it('deve fazer login de um responsável', async () => {
    const email = 'login@example.com';
    const password = '123456';

    await request(app).post('/auth/responsible/register').send({
      name: 'Responsável Login',
      email,
      password,
    });

    const response = await request(app).post('/auth/responsible/login').send({
      email,
      password,
    });

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('data');
  });

  it('deve rejeitar login com senha incorreta', async () => {
    const email = 'login-invalida@example.com';

    await request(app).post('/auth/responsible/register').send({
      name: 'Responsável Login Inválido',
      email,
      password: '123456',
    });

    const response = await request(app).post('/auth/responsible/login').send({
      email,
      password: 'senha-errada',
    });

    expect(response.status).toBe(401);
  });
});
