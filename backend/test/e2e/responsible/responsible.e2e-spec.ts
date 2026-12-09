import { jest } from '@jest/globals';
import request from 'supertest';

import app from '../../../src/app.js';
import prisma from '../../../src/config/prisma.js';
import {
  checkS3ObjectExists,
  INVALID_FORMAT_BUFFER,
  OVERSIZED_IMAGE_BUFFER,
  parsePresignedUrl,
  VALID_JPEG_BUFFER,
  VALID_PNG_BUFFER,
} from '../../utils/image-helpers.js';
import { createAndLoginResponsible } from '../../utils/test-helpers.js';

describe('Responsible', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });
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
    const { token, password } = await createAndLoginResponsible(
      app,
      'pass-update',
    );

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
    const response = await request(app).patch('/responsible/me/password').send({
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
    const response = await request(app).delete('/responsible/me');

    expect(response.status).toBe(401);
  });

  describe('Fotos e Upload de Arquivo do Responsável', () => {
    it('deve atualizar somente a foto do responsável', async () => {
      const { token, user } = await createAndLoginResponsible(
        app,
        'patch-photo-only',
      );

      const response = await request(app)
        .patch('/responsible/me')
        .set('Authorization', `Bearer ${token}`)
        .attach('photo', VALID_PNG_BUFFER, {
          filename: 'nova_foto.png',
          contentType: 'image/png',
        });

      expect(response.status).toBe(200);
      expect(response.body.data.photoUrl).toBeTruthy();
      expect(response.body.data.name).toBe(user.name);

      const userInDb = await prisma.responsible.findUnique({
        where: { id: user.id },
        include: { photo: true },
      });
      expect(userInDb?.photo?.storageKey).toBeDefined();
      expect(await checkS3ObjectExists(userInDb!.photo!.storageKey)).toBe(true);
    });

    it('deve atualizar dados textuais juntamente com a foto', async () => {
      const { token, user } = await createAndLoginResponsible(
        app,
        'patch-text-photo',
      );

      const response = await request(app)
        .patch('/responsible/me')
        .set('Authorization', `Bearer ${token}`)
        .field('name', 'Nome Atualizado Com Foto')
        .attach('photo', VALID_JPEG_BUFFER, {
          filename: 'foto.jpg',
          contentType: 'image/jpeg',
        });

      expect(response.status).toBe(200);
      expect(response.body.data.name).toBe('Nome Atualizado Com Foto');
      expect(response.body.data.photoUrl).toBeTruthy();

      const userInDb = await prisma.responsible.findUnique({
        where: { id: user.id },
        include: { photo: true },
      });
      expect(userInDb?.name).toBe('Nome Atualizado Com Foto');
      expect(userInDb?.photo?.mimeType).toBe('image/jpeg');
    });

    it('deve atualizar somente dados textuais, preservando a foto existente', async () => {
      const email = 'resp.preserve.photo@example.com';
      const registerRes = await request(app)
        .post('/auth/responsible/register')
        .field('name', 'Nome Original')
        .field('email', email)
        .field('password', 'password123')
        .attach('photo', VALID_PNG_BUFFER, {
          filename: 'foto_original.png',
          contentType: 'image/png',
        });

      const originalUser = registerRes.body.data;

      const loginRes = await request(app).post('/auth/responsible/login').send({
        email,
        password: 'password123',
      });
      const token = loginRes.body.data.accessToken;

      const userInDbBefore = await prisma.responsible.findUnique({
        where: { id: originalUser.id },
        include: { photo: true },
      });
      const originalStorageKey = userInDbBefore!.photo!.storageKey;
      const originalPhotoId = userInDbBefore!.photoFileId;

      const updateRes = await request(app)
        .patch('/responsible/me')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Nome Atualizado Sem Mexer Na Foto' });

      expect(updateRes.status).toBe(200);
      expect(updateRes.body.data.name).toBe(
        'Nome Atualizado Sem Mexer Na Foto',
      );
      expect(updateRes.body.data.photoUrl).toBeTruthy();

      const userInDbAfter = await prisma.responsible.findUnique({
        where: { id: originalUser.id },
        include: { photo: true },
      });
      expect(userInDbAfter?.photoFileId).toBe(originalPhotoId);
      expect(userInDbAfter?.photo?.storageKey).toBe(originalStorageKey);
      expect(await checkS3ObjectExists(originalStorageKey)).toBe(true);
    });

    it('deve substituir foto existente e remover a foto anterior do armazenamento e do banco', async () => {
      const email = 'resp.replace.photo@example.com';
      await request(app)
        .post('/auth/responsible/register')
        .field('name', 'Foto Substituicao')
        .field('email', email)
        .field('password', 'password123')
        .attach('photo', VALID_PNG_BUFFER, {
          filename: 'foto1.png',
          contentType: 'image/png',
        });

      const loginRes = await request(app).post('/auth/responsible/login').send({
        email,
        password: 'password123',
      });
      const token = loginRes.body.data.accessToken;

      const userBefore = await prisma.responsible.findUnique({
        where: { email },
        include: { photo: true },
      });
      const oldStorageKey = userBefore!.photo!.storageKey;
      const oldPhotoId = userBefore!.photoFileId!;
      expect(await checkS3ObjectExists(oldStorageKey)).toBe(true);

      const replaceRes = await request(app)
        .patch('/responsible/me')
        .set('Authorization', `Bearer ${token}`)
        .attach('photo', VALID_JPEG_BUFFER, {
          filename: 'foto2.jpg',
          contentType: 'image/jpeg',
        });

      expect(replaceRes.status).toBe(200);
      expect(replaceRes.body.data.photoUrl).toBeTruthy();

      const userAfter = await prisma.responsible.findUnique({
        where: { email },
        include: { photo: true },
      });
      const newStorageKey = userAfter!.photo!.storageKey;
      const newPhotoId = userAfter!.photoFileId!;

      expect(newPhotoId).not.toBe(oldPhotoId);
      expect(newStorageKey).not.toBe(oldStorageKey);

      expect(await checkS3ObjectExists(oldStorageKey)).toBe(false);
      const oldFileInDb = await prisma.file.findUnique({
        where: { id: oldPhotoId },
      });
      expect(oldFileInDb).toBeNull();

      expect(await checkS3ObjectExists(newStorageKey)).toBe(true);
      const newFileInDb = await prisma.file.findUnique({
        where: { id: newPhotoId },
      });
      expect(newFileInDb).not.toBeNull();
    });

    it('deve rejeitar atualização com formato de imagem inválido (400)', async () => {
      const { token } = await createAndLoginResponsible(
        app,
        'patch-invalid-fmt',
      );

      const response = await request(app)
        .patch('/responsible/me')
        .set('Authorization', `Bearer ${token}`)
        .attach('photo', INVALID_FORMAT_BUFFER, {
          filename: 'teste.gif',
          contentType: 'image/gif',
        });

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('INVALID_INPUT');
    });

    it('deve rejeitar atualização com arquivo acima de 5 MB (400)', async () => {
      const { token } = await createAndLoginResponsible(app, 'patch-oversized');

      const response = await request(app)
        .patch('/responsible/me')
        .set('Authorization', `Bearer ${token}`)
        .attach('photo', OVERSIZED_IMAGE_BUFFER, {
          filename: 'foto_grande.png',
          contentType: 'image/png',
        });

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('INVALID_INPUT');
    });

    it('deve rejeitar requisição sem campos e sem foto (400)', async () => {
      const { token } = await createAndLoginResponsible(app, 'patch-empty');

      const response = await request(app)
        .patch('/responsible/me')
        .set('Authorization', `Bearer ${token}`)
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.message).toContain(
        'pelo menos um campo ou uma foto',
      );
    });

    it('não deve causar inconsistência caso ocorra falha no banco durante atualização de foto', async () => {
      const email = 'resp.update.fail@example.com';
      await request(app)
        .post('/auth/responsible/register')
        .field('name', 'Foto Original Inconsistencia')
        .field('email', email)
        .field('password', 'password123')
        .attach('photo', VALID_PNG_BUFFER, {
          filename: 'foto1.png',
          contentType: 'image/png',
        });

      const loginRes = await request(app).post('/auth/responsible/login').send({
        email,
        password: 'password123',
      });
      const token = loginRes.body.data.accessToken;

      const userBefore = await prisma.responsible.findUnique({
        where: { email },
        include: { photo: true },
      });
      const originalStorageKey = userBefore!.photo!.storageKey;

      jest
        .spyOn(prisma.responsible, 'update')
        .mockRejectedValueOnce(new Error('Falha no update do banco'));

      const response = await request(app)
        .patch('/responsible/me')
        .set('Authorization', `Bearer ${token}`)
        .attach('photo', VALID_JPEG_BUFFER, {
          filename: 'foto2.jpg',
          contentType: 'image/jpeg',
        });

      expect(response.status).toBe(500);

      const userAfter = await prisma.responsible.findUnique({
        where: { email },
        include: { photo: true },
      });
      expect(userAfter?.photoFileId).toBe(userBefore?.photoFileId);
      expect(await checkS3ObjectExists(originalStorageKey)).toBe(true);
    });

    it('deve retornar photoUrl assinada válida com expiração de 1 hora quando possui foto', async () => {
      const email = 'resp.me.withphoto@example.com';
      await request(app)
        .post('/auth/responsible/register')
        .field('name', 'Responsável Me Com Foto')
        .field('email', email)
        .field('password', 'password123')
        .attach('photo', VALID_PNG_BUFFER, {
          filename: 'avatar.png',
          contentType: 'image/png',
        });

      const loginRes = await request(app).post('/auth/responsible/login').send({
        email,
        password: 'password123',
      });
      const token = loginRes.body.data.accessToken;

      const meRes = await request(app)
        .get('/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(meRes.status).toBe(200);
      expect(meRes.body.data.role).toBe('RESPONSIBLE');
      expect(meRes.body.data.user.photoUrl).toBeDefined();

      const { expiresIn, hasSignature } = parsePresignedUrl(
        meRes.body.data.user.photoUrl,
      );
      expect(expiresIn).toBe(3600);
      expect(hasSignature).toBe(true);

      expect(meRes.body.data.user).not.toHaveProperty('password');
      expect(meRes.body.data.user).not.toHaveProperty('storageKey');
      expect(meRes.body.data.user).not.toHaveProperty('photoFileId');
    });

    it('deve retornar photoUrl null quando responsável não possui foto', async () => {
      const { token } = await createAndLoginResponsible(app, 'me-sem-foto');

      const meRes = await request(app)
        .get('/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(meRes.status).toBe(200);
      expect(meRes.body.data.user.photoUrl).toBeNull();
    });

    it('deve excluir conta e remover a foto associada do armazenamento e banco', async () => {
      const email = 'resp.delete.photo@example.com';
      await request(app)
        .post('/auth/responsible/register')
        .field('name', 'Para Deletar')
        .field('email', email)
        .field('password', 'password123')
        .attach('photo', VALID_PNG_BUFFER, {
          filename: 'avatar.png',
          contentType: 'image/png',
        });

      const loginRes = await request(app).post('/auth/responsible/login').send({
        email,
        password: 'password123',
      });
      const token = loginRes.body.data.accessToken;

      const userBefore = await prisma.responsible.findUnique({
        where: { email },
        include: { photo: true },
      });
      const storageKey = userBefore!.photo!.storageKey;
      const photoId = userBefore!.photoFileId!;
      expect(await checkS3ObjectExists(storageKey)).toBe(true);

      const deleteRes = await request(app)
        .delete('/responsible/me')
        .set('Authorization', `Bearer ${token}`);

      expect(deleteRes.status).toBe(200);

      const userInDb = await prisma.responsible.findUnique({
        where: { email },
      });
      expect(userInDb).toBeNull();

      const fileInDb = await prisma.file.findUnique({ where: { id: photoId } });
      expect(fileInDb).toBeNull();
      expect(await checkS3ObjectExists(storageKey)).toBe(false);
    });

    it('deve impedir exclusão quando ainda for administrador de família e preservar a foto', async () => {
      const email = 'resp.admin.delete@example.com';
      await request(app)
        .post('/auth/responsible/register')
        .field('name', 'Admin Deletar')
        .field('email', email)
        .field('password', 'password123')
        .attach('photo', VALID_PNG_BUFFER, {
          filename: 'avatar.png',
          contentType: 'image/png',
        });

      const loginRes = await request(app).post('/auth/responsible/login').send({
        email,
        password: 'password123',
      });
      const token = loginRes.body.data.accessToken;

      await request(app)
        .post('/family')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Família do Admin' });

      const userBefore = await prisma.responsible.findUnique({
        where: { email },
        include: { photo: true },
      });
      const storageKey = userBefore!.photo!.storageKey;

      const deleteRes = await request(app)
        .delete('/responsible/me')
        .set('Authorization', `Bearer ${token}`);

      expect(deleteRes.status).toBe(409);
      expect(deleteRes.body.code).toBe('CONFLICT');

      const userAfter = await prisma.responsible.findUnique({
        where: { email },
      });
      expect(userAfter).not.toBeNull();
      expect(await checkS3ObjectExists(storageKey)).toBe(true);
    });

    it('não deve remover fotos pertencentes a outros usuários durante a exclusão', async () => {
      const emailUser1 = 'resp.other1@example.com';
      const emailUser2 = 'resp.other2@example.com';

      await request(app)
        .post('/auth/responsible/register')
        .field('name', 'Outro 1')
        .field('email', emailUser1)
        .field('password', 'password123')
        .attach('photo', VALID_PNG_BUFFER, {
          filename: 'foto1.png',
          contentType: 'image/png',
        });

      await request(app)
        .post('/auth/responsible/register')
        .field('name', 'Outro 2')
        .field('email', emailUser2)
        .field('password', 'password123')
        .attach('photo', VALID_PNG_BUFFER, {
          filename: 'foto2.png',
          contentType: 'image/png',
        });

      const user1 = await prisma.responsible.findUnique({
        where: { email: emailUser1 },
        include: { photo: true },
      });
      const user2 = await prisma.responsible.findUnique({
        where: { email: emailUser2 },
        include: { photo: true },
      });

      const keyUser1 = user1!.photo!.storageKey;
      const keyUser2 = user2!.photo!.storageKey;

      const loginRes1 = await request(app)
        .post('/auth/responsible/login')
        .send({
          email: emailUser1,
          password: 'password123',
        });
      const token1 = loginRes1.body.data.accessToken;

      const deleteRes = await request(app)
        .delete('/responsible/me')
        .set('Authorization', `Bearer ${token1}`);

      expect(deleteRes.status).toBe(200);

      expect(await checkS3ObjectExists(keyUser1)).toBe(false);
      expect(await checkS3ObjectExists(keyUser2)).toBe(true);
      const fileUser2 = await prisma.file.findUnique({
        where: { id: user2!.photoFileId! },
      });
      expect(fileUser2).not.toBeNull();
    });
  });
});
