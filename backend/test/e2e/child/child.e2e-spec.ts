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
import {
  createAndLoginChild,
  createAndLoginResponsible,
} from '../../utils/test-helpers.js';

describe('Child', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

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

  describe('Fotos e Upload de Arquivo da Criança', () => {
    it('deve atualizar somente a foto da criança autenticada', async () => {
      const { token, childUser } = await createAndLoginChild(
        app,
        'patch-photo-only',
      );

      const response = await request(app)
        .patch('/child/me')
        .set('Authorization', `Bearer ${token}`)
        .attach('photo', VALID_PNG_BUFFER, {
          filename: 'nova_foto_child.png',
          contentType: 'image/png',
        });

      expect(response.status).toBe(200);
      expect(response.body.data.photoUrl).toBeTruthy();
      expect(response.body.data.name).toBe(childUser.name);

      const childInDb = await prisma.child.findUnique({
        where: { id: childUser.id },
        include: { photo: true },
      });
      expect(childInDb?.photo?.storageKey).toBeDefined();
      expect(await checkS3ObjectExists(childInDb!.photo!.storageKey)).toBe(
        true,
      );
    });

    it('deve atualizar dados textuais junto com a foto', async () => {
      const { token, childUser } = await createAndLoginChild(
        app,
        'patch-text-photo',
      );

      const response = await request(app)
        .patch('/child/me')
        .set('Authorization', `Bearer ${token}`)
        .field('name', 'Criança Nome Alterado')
        .attach('photo', VALID_JPEG_BUFFER, {
          filename: 'foto.jpg',
          contentType: 'image/jpeg',
        });

      expect(response.status).toBe(200);
      expect(response.body.data.name).toBe('Criança Nome Alterado');
      expect(response.body.data.photoUrl).toBeTruthy();

      const childInDb = await prisma.child.findUnique({
        where: { id: childUser.id },
        include: { photo: true },
      });
      expect(childInDb?.name).toBe('Criança Nome Alterado');
      expect(childInDb?.photo?.mimeType).toBe('image/jpeg');
    });

    it('deve atualizar somente dados textuais, preservando a foto existente', async () => {
      const { token: respToken } = await createAndLoginResponsible(
        app,
        'resp-child-preserve',
      );

      const username = 'crianca_preserve_photo';
      const registerRes = await request(app)
        .post('/auth/child/register')
        .set('Authorization', `Bearer ${respToken}`)
        .field('name', 'Criança Nome Original')
        .field('username', username)
        .field('recoveryEmail', 'recupera.preserve@example.com')
        .attach('photo', VALID_PNG_BUFFER, {
          filename: 'original.png',
          contentType: 'image/png',
        });

      const loginCode = registerRes.body.data.loginCode;
      const childId = registerRes.body.data.id;

      const loginRes = await request(app).post('/auth/child/login').send({
        username,
        loginCode,
      });
      const childToken = loginRes.body.data.accessToken;

      const childBefore = await prisma.child.findUnique({
        where: { id: childId },
        include: { photo: true },
      });
      const originalStorageKey = childBefore!.photo!.storageKey;
      const originalPhotoId = childBefore!.photoFileId;

      const updateRes = await request(app)
        .patch('/child/me')
        .set('Authorization', `Bearer ${childToken}`)
        .send({ name: 'Nome Atualizado Sem Alterar Foto' });

      expect(updateRes.status).toBe(200);
      expect(updateRes.body.data.name).toBe('Nome Atualizado Sem Alterar Foto');
      expect(updateRes.body.data.photoUrl).toBeTruthy();

      const childAfter = await prisma.child.findUnique({
        where: { id: childId },
        include: { photo: true },
      });
      expect(childAfter?.photoFileId).toBe(originalPhotoId);
      expect(childAfter?.photo?.storageKey).toBe(originalStorageKey);
      expect(await checkS3ObjectExists(originalStorageKey)).toBe(true);
    });

    it('deve substituir foto existente e remover a foto anterior do armazenamento e do banco', async () => {
      const { token: respToken } = await createAndLoginResponsible(
        app,
        'resp-child-replace',
      );

      const username = 'crianca_replace_photo';
      const registerRes = await request(app)
        .post('/auth/child/register')
        .set('Authorization', `Bearer ${respToken}`)
        .field('name', 'Criança Substituir')
        .field('username', username)
        .field('recoveryEmail', 'replace@example.com')
        .attach('photo', VALID_PNG_BUFFER, {
          filename: 'foto1.png',
          contentType: 'image/png',
        });

      const loginCode = registerRes.body.data.loginCode;
      const childId = registerRes.body.data.id;

      const loginRes = await request(app).post('/auth/child/login').send({
        username,
        loginCode,
      });
      const childToken = loginRes.body.data.accessToken;

      const childBefore = await prisma.child.findUnique({
        where: { id: childId },
        include: { photo: true },
      });
      const oldStorageKey = childBefore!.photo!.storageKey;
      const oldPhotoId = childBefore!.photoFileId!;
      expect(await checkS3ObjectExists(oldStorageKey)).toBe(true);

      const replaceRes = await request(app)
        .patch('/child/me')
        .set('Authorization', `Bearer ${childToken}`)
        .attach('photo', VALID_JPEG_BUFFER, {
          filename: 'foto2.jpg',
          contentType: 'image/jpeg',
        });

      expect(replaceRes.status).toBe(200);
      expect(replaceRes.body.data.photoUrl).toBeTruthy();

      const childAfter = await prisma.child.findUnique({
        where: { id: childId },
        include: { photo: true },
      });
      const newStorageKey = childAfter!.photo!.storageKey;
      const newPhotoId = childAfter!.photoFileId!;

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
      const { token } = await createAndLoginChild(app, 'patch-invalid-fmt');

      const response = await request(app)
        .patch('/child/me')
        .set('Authorization', `Bearer ${token}`)
        .attach('photo', INVALID_FORMAT_BUFFER, {
          filename: 'teste.gif',
          contentType: 'image/gif',
        });

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('INVALID_INPUT');
    });

    it('deve rejeitar atualização com arquivo acima de 5 MB (400)', async () => {
      const { token } = await createAndLoginChild(app, 'patch-oversized');

      const response = await request(app)
        .patch('/child/me')
        .set('Authorization', `Bearer ${token}`)
        .attach('photo', OVERSIZED_IMAGE_BUFFER, {
          filename: 'foto_grande.png',
          contentType: 'image/png',
        });

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('INVALID_INPUT');
    });

    it('deve rejeitar requisição sem campos e sem foto (400)', async () => {
      const { token } = await createAndLoginChild(app, 'patch-empty');

      const response = await request(app)
        .patch('/child/me')
        .set('Authorization', `Bearer ${token}`)
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.message).toContain(
        'pelo menos um campo ou uma foto',
      );
    });

    it('garante que a criança não consegue atualizar a conta de outro usuário', async () => {
      const child1 = await createAndLoginChild(app, 'isolation-1');
      const child2 = await createAndLoginChild(app, 'isolation-2');

      const response = await request(app)
        .patch('/child/me')
        .set('Authorization', `Bearer ${child1.token}`)
        .send({
          name: 'Nome da Criança 1',
        });

      expect(response.status).toBe(200);

      const child2Db = await prisma.child.findUnique({
        where: { id: child2.childUser.id },
      });
      expect(child2Db?.name).toBe(child2.childUser.name);
    });

    it('deve impedir responsável de chamar /child/me (403)', async () => {
      const { token: respToken } = await createAndLoginResponsible(
        app,
        'resp-calls-child-me',
      );

      const response = await request(app)
        .patch('/child/me')
        .set('Authorization', `Bearer ${respToken}`)
        .send({ name: 'Nome Inválido' });

      expect(response.status).toBe(403);
    });

    it('deve retornar photoUrl assinada válida com expiração de 1 hora quando criança possui foto', async () => {
      const { token: respToken } = await createAndLoginResponsible(
        app,
        'resp-child-me-withphoto',
      );

      const username = 'crianca_me_withphoto';
      const registerRes = await request(app)
        .post('/auth/child/register')
        .set('Authorization', `Bearer ${respToken}`)
        .field('name', 'Criança Me Foto')
        .field('username', username)
        .field('recoveryEmail', 'mefoto@example.com')
        .attach('photo', VALID_PNG_BUFFER, {
          filename: 'avatar.png',
          contentType: 'image/png',
        });

      const loginCode = registerRes.body.data.loginCode;

      const loginRes = await request(app).post('/auth/child/login').send({
        username,
        loginCode,
      });
      const childToken = loginRes.body.data.accessToken;

      const meRes = await request(app)
        .get('/auth/me')
        .set('Authorization', `Bearer ${childToken}`);

      expect(meRes.status).toBe(200);
      expect(meRes.body.data.role).toBe('CHILD');
      expect(meRes.body.data.user.photoUrl).toBeDefined();

      const { expiresIn, hasSignature } = parsePresignedUrl(
        meRes.body.data.user.photoUrl,
      );
      expect(expiresIn).toBe(3600);
      expect(hasSignature).toBe(true);

      expect(meRes.body.data.user).not.toHaveProperty('loginCode');
      expect(meRes.body.data.user).not.toHaveProperty('storageKey');
      expect(meRes.body.data.user).not.toHaveProperty('photoFileId');
    });

    it('deve retornar photoUrl null quando criança não possui foto', async () => {
      const { token } = await createAndLoginChild(app, 'child-me-nofoto');

      const meRes = await request(app)
        .get('/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(meRes.status).toBe(200);
      expect(meRes.body.data.user.photoUrl).toBeNull();
    });

    it('deve excluir conta e remover a foto associada do armazenamento e do banco', async () => {
      const { token: respToken } = await createAndLoginResponsible(
        app,
        'resp-child-del-photo',
      );

      const username = 'crianca_del_photo';
      const registerRes = await request(app)
        .post('/auth/child/register')
        .set('Authorization', `Bearer ${respToken}`)
        .field('name', 'Criança Para Deletar')
        .field('username', username)
        .field('recoveryEmail', 'delphoto@example.com')
        .attach('photo', VALID_PNG_BUFFER, {
          filename: 'avatar.png',
          contentType: 'image/png',
        });

      const loginCode = registerRes.body.data.loginCode;
      const childId = registerRes.body.data.id;

      const loginRes = await request(app).post('/auth/child/login').send({
        username,
        loginCode,
      });
      const childToken = loginRes.body.data.accessToken;

      const childBefore = await prisma.child.findUnique({
        where: { id: childId },
        include: { photo: true },
      });
      const storageKey = childBefore!.photo!.storageKey;
      const photoId = childBefore!.photoFileId!;
      expect(await checkS3ObjectExists(storageKey)).toBe(true);

      const deleteRes = await request(app)
        .delete('/child/me')
        .set('Authorization', `Bearer ${childToken}`);

      expect(deleteRes.status).toBe(200);

      const childInDb = await prisma.child.findUnique({
        where: { id: childId },
      });
      expect(childInDb).toBeNull();

      const fileInDb = await prisma.file.findUnique({ where: { id: photoId } });
      expect(fileInDb).toBeNull();
      expect(await checkS3ObjectExists(storageKey)).toBe(false);
    });

    it('não deve remover fotos pertencentes a outros usuários durante exclusão da criança', async () => {
      const { token: respToken } = await createAndLoginResponsible(
        app,
        'resp-other-child',
      );

      const reg1 = await request(app)
        .post('/auth/child/register')
        .set('Authorization', `Bearer ${respToken}`)
        .field('name', 'Criança 1')
        .field('username', 'crianca_outra_1')
        .field('recoveryEmail', 'outra1@example.com')
        .attach('photo', VALID_PNG_BUFFER, {
          filename: 'foto1.png',
          contentType: 'image/png',
        });

      const reg2 = await request(app)
        .post('/auth/child/register')
        .set('Authorization', `Bearer ${respToken}`)
        .field('name', 'Criança 2')
        .field('username', 'crianca_outra_2')
        .field('recoveryEmail', 'outra2@example.com')
        .attach('photo', VALID_PNG_BUFFER, {
          filename: 'foto2.png',
          contentType: 'image/png',
        });

      const child1 = await prisma.child.findUnique({
        where: { id: reg1.body.data.id },
        include: { photo: true },
      });
      const child2 = await prisma.child.findUnique({
        where: { id: reg2.body.data.id },
        include: { photo: true },
      });

      const keyChild1 = child1!.photo!.storageKey;
      const keyChild2 = child2!.photo!.storageKey;

      const loginRes1 = await request(app).post('/auth/child/login').send({
        username: 'crianca_outra_1',
        loginCode: reg1.body.data.loginCode,
      });
      const child1Token = loginRes1.body.data.accessToken;

      const deleteRes = await request(app)
        .delete('/child/me')
        .set('Authorization', `Bearer ${child1Token}`);

      expect(deleteRes.status).toBe(200);

      expect(await checkS3ObjectExists(keyChild1)).toBe(false);
      expect(await checkS3ObjectExists(keyChild2)).toBe(true);
      const fileChild2 = await prisma.file.findUnique({
        where: { id: child2!.photoFileId! },
      });
      expect(fileChild2).not.toBeNull();
    });
  });

  describe('POST /child/me/login-code/regenerate', () => {
    it('deve regenerar o código de acesso retornando { loginCode: string } sem double-wrapping', async () => {
      const { token, loginCode: oldCode } = await createAndLoginChild(
        app,
        'regen-code',
      );

      const response = await request(app)
        .post('/child/me/login-code/regenerate')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(typeof response.body.data.loginCode).toBe('string');
      expect(response.body.data.loginCode).not.toBe(oldCode);
    });
  });
});
