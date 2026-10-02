import request from 'supertest';

import app from '../../../src/app.js';
import { createAndLoginChild } from '../../utils/test-helpers.js';

describe('Child', () => {
  it('deve atualizar os dados da criança autenticada', async () => {
    const { token } = await createAndLoginChild(app, 'child-update');

    const response = await request(app)
      .patch('/child/me')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Criança Atualizada',
      });

    expect(response.status).toBe(200);
  });

  it('deve rejeitar atualização para username já utilizado', async () => {
    const child1 = await createAndLoginChild(app, 'child-dup-1');
    const child2 = await createAndLoginChild(app, 'child-dup-2');

    const response = await request(app)
      .patch('/child/me')
      .set('Authorization', `Bearer ${child2.token}`)
      .send({
        username: child1.username,
      });

    expect(response.status).toBe(409);
  });

  it('deve rejeitar atualização da criança sem autenticação', async () => {
    const response = await request(app).patch('/child/me').send({
      name: 'Criança Sem Token',
    });

    expect(response.status).toBe(401);
  });

  it('deve excluir a própria criança autenticada', async () => {
    const { token } = await createAndLoginChild(app, 'child-delete');

    const response = await request(app)
      .delete('/child/me')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
  });
});
