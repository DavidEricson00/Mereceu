import request from 'supertest';

import app from '../../src/app.js';

describe('Health', () => {
  it('deve retornar o status de saúde da API (200 OK)', async () => {
    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
  });
});
