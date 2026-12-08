import request from 'supertest';

import app from '../../../src/app.js';
import prisma from '../../../src/config/prisma.js';
import {
  parsePresignedUrl,
  VALID_JPEG_BUFFER,
  VALID_PNG_BUFFER,
} from '../../utils/image-helpers.js';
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

  describe('Fotos dos Membros da Família', () => {
    it('deve retornar photoUrl assinada para membros com foto e null para membros sem foto em GET /family/{familyId}', async () => {
      const adminEmail = 'admin.family.photos.inline@example.com';
      const adminRegRes = await request(app)
        .post('/auth/responsible/register')
        .field('name', 'Admin Com Foto')
        .field('email', adminEmail)
        .field('password', 'password123')
        .attach('photo', VALID_PNG_BUFFER, {
          filename: 'admin.png',
          contentType: 'image/png',
        });
      const adminId = adminRegRes.body.data.id;

      const adminLoginRes = await request(app)
        .post('/auth/responsible/login')
        .send({ email: adminEmail, password: 'password123' });
      const adminToken = adminLoginRes.body.data.accessToken;

      const familyRes = await request(app)
        .post('/family')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Família Fotos Teste Inline' });
      const familyId = familyRes.body.data.id;
      const inviteCode = familyRes.body.data.inviteCode;

      const { token: memberRespToken, user: memberResp } =
        await createAndLoginResponsible(app, 'family-inline-member-nofoto');
      await request(app)
        .post('/family/join')
        .set('Authorization', `Bearer ${memberRespToken}`)
        .send({ inviteCode });

      const child1Username = 'child1_inline_photo';
      const child1RegRes = await request(app)
        .post('/auth/child/register')
        .set('Authorization', `Bearer ${adminToken}`)
        .field('name', 'Criança Com Foto')
        .field('username', child1Username)
        .field('recoveryEmail', 'c1inline@example.com')
        .attach('photo', VALID_JPEG_BUFFER, {
          filename: 'child.jpg',
          contentType: 'image/jpeg',
        });
      const child1Id = child1RegRes.body.data.id;

      await request(app)
        .post(`/family/${familyId}/children`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ username: child1Username });

      const child2Username = 'child2_inline_nophoto';
      const child2RegRes = await request(app)
        .post('/auth/child/register')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Criança Sem Foto',
          username: child2Username,
          recoveryEmail: 'c2inline@example.com',
        });
      const child2Id = child2RegRes.body.data.id;

      await request(app)
        .post(`/family/${familyId}/children`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ username: child2Username });

      const response = await request(app)
        .get(`/family/${familyId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      const familyData = response.body.data;

      expect(familyData.id).toBe(familyId);
      expect(familyData.name).toBe('Família Fotos Teste Inline');
      expect(familyData.inviteCode).toBe(inviteCode);

      const adminMember = familyData.responsibles.find(
        (r: { responsible: { id: string } }) => r.responsible.id === adminId,
      );
      expect(adminMember).toBeDefined();
      expect(adminMember.role).toBe('ADMINISTRADOR');
      expect(adminMember.responsible.photoUrl).toBeDefined();
      expect(typeof adminMember.responsible.photoUrl).toBe('string');

      const { expiresIn: adminExp, hasSignature: adminSig } = parsePresignedUrl(
        adminMember.responsible.photoUrl,
      );
      expect(adminExp).toBe(3600);
      expect(adminSig).toBe(true);

      const normalMember = familyData.responsibles.find(
        (r: { responsible: { id: string } }) =>
          r.responsible.id === memberResp.id,
      );
      expect(normalMember).toBeDefined();
      expect(normalMember.role).toBe('RESPONSAVEL');
      expect(normalMember.responsible.photoUrl).toBeNull();

      const childWithPhoto = familyData.children.find(
        (c: { child: { id: string } }) => c.child.id === child1Id,
      );
      expect(childWithPhoto).toBeDefined();
      expect(childWithPhoto.child.photoUrl).toBeDefined();
      expect(typeof childWithPhoto.child.photoUrl).toBe('string');

      const { expiresIn: childExp, hasSignature: childSig } = parsePresignedUrl(
        childWithPhoto.child.photoUrl,
      );
      expect(childExp).toBe(3600);
      expect(childSig).toBe(true);

      const childWithoutPhoto = familyData.children.find(
        (c: { child: { id: string } }) => c.child.id === child2Id,
      );
      expect(childWithoutPhoto).toBeDefined();
      expect(childWithoutPhoto.child.photoUrl).toBeNull();

      const fetchAdminPhoto = await fetch(adminMember.responsible.photoUrl);
      expect(fetchAdminPhoto.status).toBe(200);
      const adminBuffer = Buffer.from(await fetchAdminPhoto.arrayBuffer());
      expect(adminBuffer.equals(VALID_PNG_BUFFER)).toBe(true);

      const fetchChildPhoto = await fetch(childWithPhoto.child.photoUrl);
      expect(fetchChildPhoto.status).toBe(200);
      const childBuffer = Buffer.from(await fetchChildPhoto.arrayBuffer());
      expect(childBuffer.equals(VALID_JPEG_BUFFER)).toBe(true);

      expect(adminMember.responsible).not.toHaveProperty('password');
      expect(adminMember.responsible).not.toHaveProperty('storageKey');
      expect(adminMember.responsible).not.toHaveProperty('photoFileId');
      expect(childWithPhoto.child).not.toHaveProperty('loginCode');
      expect(childWithPhoto.child).not.toHaveProperty('storageKey');
      expect(childWithPhoto.child).not.toHaveProperty('photoFileId');
    });
  });

  describe('Código de convite inválido e preservação de pontos ao sair e voltar', () => {
    it('deve retornar mensagem contextual ao tentar entrar com código de família inexistente', async () => {
      const { token } = await createAndLoginResponsible(
        app,
        'join_invalid_code_msg',
      );

      const response = await request(app)
        .post('/family/join')
        .set('Authorization', `Bearer ${token}`)
        .send({ inviteCode: 'ZZZ999' });

      expect(response.status).toBe(404);
      expect(response.body.message).toBe(
        'Não foi possível encontrar a família. Confira o código e tente de novo.',
      );
    });

    it('deve revogar acesso ao sair, ocultar de listagens e preservar pontos ao reentrar por código sem duplicar vínculo', async () => {
      const { token: adminToken } = await createAndLoginResponsible(
        app,
        'soft_leave_admin',
      );
      const familyRes = await request(app)
        .post('/family')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Família Pontos Preservados' });
      const familyId = familyRes.body.data.id as string;
      const inviteCode = familyRes.body.data.inviteCode as string;

      const child = await createAndLoginChild(app, 'soft_leave_child');
      const childId = child.childUser.id as string;

      await request(app)
        .post('/family/join')
        .set('Authorization', `Bearer ${child.token}`)
        .send({ inviteCode });

      await prisma.familyChild.update({
        where: { familyId_childId: { familyId, childId } },
        data: { points: 135 },
      });

      // Criança sai da família
      const leaveRes = await request(app)
        .delete(`/family/${familyId}/membership`)
        .set('Authorization', `Bearer ${child.token}`);
      expect(leaveRes.status).toBe(200);

      // Acesso revogado e oculta das listagens
      const childGetRes = await request(app)
        .get(`/family/${familyId}`)
        .set('Authorization', `Bearer ${child.token}`);
      expect(childGetRes.status).toBe(404);

      const childListRes = await request(app)
        .get('/family')
        .set('Authorization', `Bearer ${child.token}`);
      expect(childListRes.status).toBe(200);
      expect(childListRes.body.data).toHaveLength(0);

      const adminDetailsRes = await request(app)
        .get(`/family/${familyId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminDetailsRes.status).toBe(200);
      expect(adminDetailsRes.body.data.children).toHaveLength(0);

      // Reentrada por código reativa o vínculo e preserva os 135 pontos
      const rejoinRes = await request(app)
        .post('/family/join')
        .set('Authorization', `Bearer ${child.token}`)
        .send({ inviteCode });
      expect(rejoinRes.status).toBe(200);

      const linksCount = await prisma.familyChild.count({
        where: { familyId, childId },
      });
      expect(linksCount).toBe(1);

      const pointsRes = await request(app)
        .get(`/family/${familyId}/children/${childId}/points`)
        .set('Authorization', `Bearer ${child.token}`);
      expect(pointsRes.status).toBe(200);
      expect(pointsRes.body.data.points).toBe(135);
    });
  });
});
