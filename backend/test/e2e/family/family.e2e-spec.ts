import request from 'supertest';

import app from '../../../src/app.js';
import {
  createAndLoginResponsible,
  createAndLoginChild,
} from '../../utils/test-helpers.js';

describe('Family', () => {
  it('deve criar uma família como responsável autenticado', async () => {
    const { token } = await createAndLoginResponsible(app, 'family-create');

    const response = await request(app)
      .post('/family/')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Família Teste' });

    expect(response.status).toBe(201);
  });

  it('deve impedir criança de criar uma família', async () => {
    const { token } = await createAndLoginChild(app, 'family-child-create');

    const response = await request(app)
      .post('/family/')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Família da Criança' });

    expect(response.status).toBe(403);
  });

  it('deve permitir que um responsável entre em uma família por convite', async () => {
    const admin = await createAndLoginResponsible(app, 'family-join-admin');
    const member = await createAndLoginResponsible(app, 'family-join-member');

    const familyResponse = await request(app)
      .post('/family/')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'Família Convite' });

    const inviteCode = familyResponse.body.data.inviteCode;

    const response = await request(app)
      .post('/family/join')
      .set('Authorization', `Bearer ${member.token}`)
      .send({ inviteCode });

    expect(response.status).toBe(200);
  });

  it('deve rejeitar entrada em família com código de convite inválido', async () => {
    const { token } = await createAndLoginResponsible(
      app,
      'family-invalid-join',
    );

    const response = await request(app)
      .post('/family/join')
      .set('Authorization', `Bearer ${token}`)
      .send({ inviteCode: 'codigo-inexistente-123' });

    expect(response.status).toBe(404);
  });

  it('deve rejeitar entrada duplicada na mesma família', async () => {
    const admin = await createAndLoginResponsible(app, 'family-dup-admin');
    const member = await createAndLoginResponsible(app, 'family-dup-member');

    const familyResponse = await request(app)
      .post('/family/')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'Família Entrada Duplicada' });

    const inviteCode = familyResponse.body.data.inviteCode;

    await request(app)
      .post('/family/join')
      .set('Authorization', `Bearer ${member.token}`)
      .send({ inviteCode });

    const response = await request(app)
      .post('/family/join')
      .set('Authorization', `Bearer ${member.token}`)
      .send({ inviteCode });

    expect(response.status).toBe(409);
  });

  it('deve listar as famílias do responsável autenticado', async () => {
    const { token } = await createAndLoginResponsible(app, 'family-list');

    await request(app)
      .post('/family/')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Família Para Listar' });

    const response = await request(app)
      .get('/family')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('data');
  });

  it('não deve expor o código de convite para membro comum', async () => {
    const admin = await createAndLoginResponsible(
      app,
      'family-hide-code-admin',
    );
    const member = await createAndLoginResponsible(
      app,
      'family-hide-code-member',
    );

    const familyResponse = await request(app)
      .post('/family/')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'Família Código Oculto' });

    await request(app)
      .post('/family/join')
      .set('Authorization', `Bearer ${member.token}`)
      .send({ inviteCode: familyResponse.body.data.inviteCode });

    const response = await request(app)
      .get('/family')
      .set('Authorization', `Bearer ${member.token}`);

    expect(response.status).toBe(200);
    expect(response.body.data[0]).not.toHaveProperty('inviteCode');
  });

  it('deve exibir o código de convite para o administrador', async () => {
    const { token } = await createAndLoginResponsible(app, 'family-show-code');

    await request(app)
      .post('/family/')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Família Código Admin' });

    const response = await request(app)
      .get('/family')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.data[0]).toHaveProperty('inviteCode');
  });

  it('deve buscar uma família pelo ID', async () => {
    const { token } = await createAndLoginResponsible(app, 'family-find-by-id');

    const familyResponse = await request(app)
      .post('/family/')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Família Buscar' });

    const response = await request(app)
      .get(`/family/${familyResponse.body.data.id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('data');
  });

  it('deve impedir acesso à família por um responsável que não é membro', async () => {
    const owner = await createAndLoginResponsible(app, 'family-owner');
    const outsider = await createAndLoginResponsible(app, 'family-outsider');

    const familyResponse = await request(app)
      .post('/family/')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ name: 'Família Privada' });

    const response = await request(app)
      .get(`/family/${familyResponse.body.data.id}`)
      .set('Authorization', `Bearer ${outsider.token}`);

    expect(response.status).toBe(403);
  });

  it('deve atualizar os dados da família como administrador', async () => {
    const { token } = await createAndLoginResponsible(app, 'family-update');

    const familyResponse = await request(app)
      .post('/family/')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Família Original' });

    const response = await request(app)
      .patch(`/family/${familyResponse.body.data.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Família Atualizada' });

    expect(response.status).toBe(200);
  });

  it('deve impedir membro comum de atualizar a família', async () => {
    const admin = await createAndLoginResponsible(
      app,
      'family-update-fail-admin',
    );
    const member = await createAndLoginResponsible(
      app,
      'family-update-fail-member',
    );

    const familyResponse = await request(app)
      .post('/family/')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'Família Para Atualizar' });

    await request(app)
      .post('/family/join')
      .set('Authorization', `Bearer ${member.token}`)
      .send({ inviteCode: familyResponse.body.data.inviteCode });

    const response = await request(app)
      .patch(`/family/${familyResponse.body.data.id}`)
      .set('Authorization', `Bearer ${member.token}`)
      .send({ name: 'Nome Alterado Pelo Membro' });

    expect(response.status).toBe(403);
  });

  it('deve excluir a família como administrador', async () => {
    const { token } = await createAndLoginResponsible(app, 'family-delete');

    const familyResponse = await request(app)
      .post('/family/')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Família Para Excluir' });

    const response = await request(app)
      .delete(`/family/${familyResponse.body.data.id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
  });

  it('deve impedir membro comum de excluir a família', async () => {
    const admin = await createAndLoginResponsible(
      app,
      'family-delete-fail-admin',
    );
    const member = await createAndLoginResponsible(
      app,
      'family-delete-fail-member',
    );

    const familyResponse = await request(app)
      .post('/family/')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'Família Delete Membro' });

    await request(app)
      .post('/family/join')
      .set('Authorization', `Bearer ${member.token}`)
      .send({ inviteCode: familyResponse.body.data.inviteCode });

    const response = await request(app)
      .delete(`/family/${familyResponse.body.data.id}`)
      .set('Authorization', `Bearer ${member.token}`);

    expect(response.status).toBe(403);
  });

  it('deve regenerar o código de convite como administrador', async () => {
    const { token } = await createAndLoginResponsible(
      app,
      'family-regen-invite',
    );

    const familyResponse = await request(app)
      .post('/family/')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Família Regenerar Convite' });

    const oldInviteCode = familyResponse.body.data.inviteCode;

    const response = await request(app)
      .post(`/family/${familyResponse.body.data.id}/invite-code/regenerate`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.data.inviteCode).toBeDefined();
    expect(response.body.data.inviteCode).not.toBe(oldInviteCode);
  });

  it('deve permitir que um membro saia da família', async () => {
    const admin = await createAndLoginResponsible(app, 'family-leave-admin');
    const member = await createAndLoginResponsible(app, 'family-leave-member');

    const familyResponse = await request(app)
      .post('/family/')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'Família Para Sair' });

    await request(app)
      .post('/family/join')
      .set('Authorization', `Bearer ${member.token}`)
      .send({ inviteCode: familyResponse.body.data.inviteCode });

    const response = await request(app)
      .delete(`/family/${familyResponse.body.data.id}/membership`)
      .set('Authorization', `Bearer ${member.token}`);

    expect(response.status).toBe(200);
  });

  it('deve impedir o último administrador de sair da família', async () => {
    const { token } = await createAndLoginResponsible(
      app,
      'family-last-admin-leave',
    );

    const familyResponse = await request(app)
      .post('/family/')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Família Último Admin' });

    const response = await request(app)
      .delete(`/family/${familyResponse.body.data.id}/membership`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(409);
  });

  it('deve permitir que o administrador altere o papel de um responsável', async () => {
    const admin = await createAndLoginResponsible(app, 'family-role-admin');
    const member = await createAndLoginResponsible(app, 'family-role-member');

    const familyResponse = await request(app)
      .post('/family/')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'Família Role' });

    await request(app)
      .post('/family/join')
      .set('Authorization', `Bearer ${member.token}`)
      .send({ inviteCode: familyResponse.body.data.inviteCode });

    const memberMe = await request(app)
      .get('/auth/me')
      .set('Authorization', `Bearer ${member.token}`);

    const response = await request(app)
      .patch(
        `/family/${familyResponse.body.data.id}/responsibles/${memberMe.body.data.user.id}/role`,
      )
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ newRole: 'ADMINISTRADOR' });

    expect(response.status).toBe(200);
  });

  it('deve impedir membro comum de alterar o papel de um responsável', async () => {
    const admin = await createAndLoginResponsible(
      app,
      'family-role-fail-admin',
    );
    const member = await createAndLoginResponsible(
      app,
      'family-role-fail-member',
    );

    const familyResponse = await request(app)
      .post('/family/')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'Família Role Permission' });

    await request(app)
      .post('/family/join')
      .set('Authorization', `Bearer ${member.token}`)
      .send({ inviteCode: familyResponse.body.data.inviteCode });

    const memberMe = await request(app)
      .get('/auth/me')
      .set('Authorization', `Bearer ${member.token}`);

    const response = await request(app)
      .patch(
        `/family/${familyResponse.body.data.id}/responsibles/${memberMe.body.data.user.id}/role`,
      )
      .set('Authorization', `Bearer ${member.token}`)
      .send({ newRole: 'ADMINISTRADOR' });

    expect(response.status).toBe(403);
  });

  it('deve impedir rebaixamento do último administrador da família', async () => {
    const { token } = await createAndLoginResponsible(
      app,
      'family-demote-last-admin',
    );

    const familyResponse = await request(app)
      .post('/family/')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Família Último Admin Role' });

    const meResponse = await request(app)
      .get('/auth/me')
      .set('Authorization', `Bearer ${token}`);

    const response = await request(app)
      .patch(
        `/family/${familyResponse.body.data.id}/responsibles/${meResponse.body.data.user.id}/role`,
      )
      .set('Authorization', `Bearer ${token}`)
      .send({ newRole: 'RESPONSAVEL' });

    expect(response.status).toBe(409);
  });

  it('deve permitir que o administrador remova um responsável da família', async () => {
    const admin = await createAndLoginResponsible(app, 'family-rm-resp-admin');
    const member = await createAndLoginResponsible(
      app,
      'family-rm-resp-member',
    );

    const familyResponse = await request(app)
      .post('/family/')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'Família Remove Responsável' });

    await request(app)
      .post('/family/join')
      .set('Authorization', `Bearer ${member.token}`)
      .send({ inviteCode: familyResponse.body.data.inviteCode });

    const memberMe = await request(app)
      .get('/auth/me')
      .set('Authorization', `Bearer ${member.token}`);

    const response = await request(app)
      .delete(
        `/family/${familyResponse.body.data.id}/responsibles/${memberMe.body.data.user.id}`,
      )
      .set('Authorization', `Bearer ${admin.token}`);

    expect(response.status).toBe(200);
  });

  it('deve impedir o único administrador de se remover da família', async () => {
    const { token } = await createAndLoginResponsible(
      app,
      'family-rm-last-admin',
    );

    const familyResponse = await request(app)
      .post('/family/')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Família Único Admin Remove' });

    const meResponse = await request(app)
      .get('/auth/me')
      .set('Authorization', `Bearer ${token}`);

    const response = await request(app)
      .delete(
        `/family/${familyResponse.body.data.id}/responsibles/${meResponse.body.data.user.id}`,
      )
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(403);
  });

  it('deve permitir que o administrador adicione uma criança à família', async () => {
    const { token } = await createAndLoginResponsible(app, 'family-add-child');

    const familyResponse = await request(app)
      .post('/family/')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Família Add Child' });

    await request(app)
      .post('/auth/child/register')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Criança Add Family',
        username: 'criancaaddfamily',
        birthDate: '2015-05-10',
        recoveryEmail: 'recuperacao.add.family@example.com',
      });

    const response = await request(app)
      .post(`/family/${familyResponse.body.data.id}/children`)
      .set('Authorization', `Bearer ${token}`)
      .send({ username: 'criancaaddfamily' });

    expect(response.status).toBe(201);
  });

  it('deve rejeitar adição de criança que não existe na família', async () => {
    const { token } = await createAndLoginResponsible(
      app,
      'family-add-child-notfound',
    );

    const familyResponse = await request(app)
      .post('/family/')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Família Add Child Not Found' });

    const response = await request(app)
      .post(`/family/${familyResponse.body.data.id}/children`)
      .set('Authorization', `Bearer ${token}`)
      .send({ username: 'criancaque_nao_existe' });

    expect(response.status).toBe(404);
  });

  it('deve rejeitar adição de criança que já pertence à família', async () => {
    const { token } = await createAndLoginResponsible(
      app,
      'family-add-child-dup',
    );

    const familyResponse = await request(app)
      .post('/family/')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Família Add Child Duplicate' });

    await request(app)
      .post('/auth/child/register')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Criança Duplicada',
        username: 'criancaduplicada',
        birthDate: '2015-05-10',
        recoveryEmail: 'recuperacao.duplicada@example.com',
      });

    const familyId = familyResponse.body.data.id;

    await request(app)
      .post(`/family/${familyId}/children`)
      .set('Authorization', `Bearer ${token}`)
      .send({ username: 'criancaduplicada' });

    const response = await request(app)
      .post(`/family/${familyId}/children`)
      .set('Authorization', `Bearer ${token}`)
      .send({ username: 'criancaduplicada' });

    expect(response.status).toBe(409);
  });

  it('deve permitir que o administrador remova uma criança da família', async () => {
    const { token } = await createAndLoginResponsible(app, 'family-rm-child');

    const familyResponse = await request(app)
      .post('/family/')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Família Remove Child' });

    const childResponse = await request(app)
      .post('/auth/child/register')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Criança Para Remover',
        username: 'criancaremover',
        birthDate: '2015-05-10',
        recoveryEmail: 'recuperacao.remover@example.com',
      });

    const familyId = familyResponse.body.data.id;
    const childId = childResponse.body.data.id;

    await request(app)
      .post(`/family/${familyId}/children`)
      .set('Authorization', `Bearer ${token}`)
      .send({ username: 'criancaremover' });

    const response = await request(app)
      .delete(`/family/${familyId}/children/${childId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
  });

  it('deve rejeitar remoção de criança que não pertence à família', async () => {
    const { token } = await createAndLoginResponsible(
      app,
      'family-rm-child-notlinked',
    );

    const familyResponse = await request(app)
      .post('/family/')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Família Sem Criança' });

    const childResponse = await request(app)
      .post('/auth/child/register')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Criança Outra Família',
        username: 'criancaoutrafamilia',
        birthDate: '2015-05-10',
        recoveryEmail: 'recuperacao.outra@example.com',
      });

    const response = await request(app)
      .delete(
        `/family/${familyResponse.body.data.id}/children/${childResponse.body.data.id}`,
      )
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(404);
  });
});
