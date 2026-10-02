import request from 'supertest';

import app from '../../../src/app.js';
import { createAndLoginResponsible } from '../../utils/test-helpers.js';

describe('Responsible', () => {
  it('deve buscar os dados do responsável autenticado', async () => {
    const { token } = await createAndLoginResponsible(app, 'me');

    const response = await request(app)
      .get('/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
  });

  it('deve rejeitar acesso aos dados do responsável sem token', async () => {
    const response = await request(app).get('/auth/me');
    expect(response.status).toBe(401);
  });

  it('deve atualizar os dados do responsável autenticado', async () => {
    const { token } = await createAndLoginResponsible(app, 'update');

    const response = await request(app)
      .patch('/responsible/me')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Responsável Atualizado',
      });

    expect(response.status).toBe(200);
  });

  it('deve rejeitar atualização para email já utilizado', async () => {
    const user1 = await createAndLoginResponsible(app, 'update-dup-1');
    const user2 = await createAndLoginResponsible(app, 'update-dup-2');

    const response = await request(app)
      .patch('/responsible/me')
      .set('Authorization', `Bearer ${user1.token}`)
      .send({
        email: user2.email,
      });

    expect(response.status).toBe(409);
  });

  it('deve rejeitar atualização do responsável sem autenticação', async () => {
    const response = await request(app).patch('/responsible/me').send({
      name: 'Nome Sem Token',
    });

    expect(response.status).toBe(401);
  });

  it('deve atualizar a senha do responsável com a senha atual correta', async () => {
    const { token, password } = await createAndLoginResponsible(app, 'pass-update');

    const response = await request(app)
      .patch('/responsible/me/password')
      .set('Authorization', `Bearer ${token}`)
      .send({
        currentPassword: password,
        newPassword: '654321',
      });

    expect(response.status).toBe(200);
  });

  it('deve rejeitar alteração de senha com a senha atual incorreta', async () => {
    const { token } = await createAndLoginResponsible(app, 'pass-invalid');

    const response = await request(app)
      .patch('/responsible/me/password')
      .set('Authorization', `Bearer ${token}`)
      .send({
        currentPassword: 'senha-errada-qualquer',
        newPassword: '654321',
      });

    expect(response.status).toBe(401);
  });

  it('deve rejeitar alteração de senha sem autenticação', async () => {
    const response = await request(app)
      .patch('/responsible/me/password')
      .send({
        currentPassword: '123456',
        newPassword: '654321',
      });

    expect(response.status).toBe(401);
  });

  it('deve excluir a própria conta do responsável autenticado', async () => {
    const { token } = await createAndLoginResponsible(app, 'delete-me');

    const response = await request(app)
      .delete('/responsible/me')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
  });

  it('deve rejeitar exclusão da conta do responsável sem autenticação', async () => {
    const response = await request(app)
      .delete('/responsible/me');

    expect(response.status).toBe(401);
  });
});
