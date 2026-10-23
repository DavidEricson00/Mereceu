import { jest } from '@jest/globals';
import request from 'supertest';

import app from '../../../src/app.js';
import prisma from '../../../src/config/prisma.js';
import {
  checkS3ObjectExists,
  INVALID_FORMAT_BUFFER,
  OVERSIZED_IMAGE_BUFFER,
  parsePresignedUrl,
  VALID_PNG_BUFFER,
  VALID_WEBP_BUFFER,
} from '../../utils/image-helpers.js';
import {
  createAndLoginResponsible,
  createAndLoginChild,
} from '../../utils/test-helpers.js';

describe('Auth - Child', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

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
    expect(response.body.data.photoUrl).toBeNull();
  });

  it('deve cadastrar criança com foto PNG válida via multipart/form-data', async () => {
    const { token: respToken } = await createAndLoginResponsible(
      app,
      'resp-child-foto-png',
    );

    const username = 'crianca_com_foto_png';
    const response = await request(app)
      .post('/auth/child/register')
      .set('Authorization', `Bearer ${respToken}`)
      .field('name', 'Criança Foto PNG')
      .field('username', username)
      .field('recoveryEmail', 'recupera.foto.png@example.com')
      .attach('photo', VALID_PNG_BUFFER, {
        filename: 'child_avatar.png',
        contentType: 'image/png',
      });

    expect(response.status).toBe(201);
    expect(response.body.data.photoUrl).toBeDefined();
    expect(typeof response.body.data.photoUrl).toBe('string');
    expect(response.body.data.username).toBe(username);

    const childInDb = await prisma.child.findUnique({
      where: { username },
      include: { photo: true },
    });
    expect(childInDb?.photoFileId).toBeDefined();
    expect(childInDb?.photo).not.toBeNull();
    expect(childInDb?.photo?.mimeType).toBe('image/png');
    expect(childInDb?.photo?.storageKey).toMatch(
      /^profiles\/children\/.+\.png$/,
    );

    const existsInS3 = await checkS3ObjectExists(childInDb!.photo!.storageKey);
    expect(existsInS3).toBe(true);

    const { expiresIn, hasSignature, hasAlgorithm } = parsePresignedUrl(
      response.body.data.photoUrl,
    );
    expect(hasSignature).toBe(true);
    expect(hasAlgorithm).toBe(true);
    expect(expiresIn).toBe(3600);

    const fetchRes = await fetch(response.body.data.photoUrl);
    expect(fetchRes.status).toBe(200);
    const fetchedBuffer = Buffer.from(await fetchRes.arrayBuffer());
    expect(fetchedBuffer.equals(VALID_PNG_BUFFER)).toBe(true);
  });

  it('deve cadastrar criança com foto WebP válida', async () => {
    const { token: respToken } = await createAndLoginResponsible(
      app,
      'resp-child-foto-webp',
    );

    const username = 'crianca_com_foto_webp';
    const response = await request(app)
      .post('/auth/child/register')
      .set('Authorization', `Bearer ${respToken}`)
      .field('name', 'Criança Foto WebP')
      .field('username', username)
      .field('recoveryEmail', 'recupera.foto.webp@example.com')
      .attach('photo', VALID_WEBP_BUFFER, {
        filename: 'child.webp',
        contentType: 'image/webp',
      });

    expect(response.status).toBe(201);
    expect(response.body.data.photoUrl).toBeTruthy();

    const childInDb = await prisma.child.findUnique({
      where: { username },
      include: { photo: true },
    });
    expect(childInDb?.photo?.mimeType).toBe('image/webp');
    expect(childInDb?.photo?.storageKey).toMatch(
      /^profiles\/children\/.+\.webp$/,
    );
    expect(await checkS3ObjectExists(childInDb!.photo!.storageKey)).toBe(true);
  });

  it('deve rejeitar cadastro de criança quando autenticado com papel CHILD (403)', async () => {
    const { token: childToken } = await createAndLoginChild(
      app,
      'child-creates-child',
    );

    const response = await request(app)
      .post('/auth/child/register')
      .set('Authorization', `Bearer ${childToken}`)
      .field('name', 'Tentativa de Criar Criança')
      .field('username', 'crianca_proibida')
      .field('recoveryEmail', 'proibida@example.com')
      .attach('photo', VALID_PNG_BUFFER, {
        filename: 'foto.png',
        contentType: 'image/png',
      });

    expect(response.status).toBe(403);
  });

  it('deve rejeitar cadastro de criança com formato de imagem não permitido (400)', async () => {
    const { token: respToken } = await createAndLoginResponsible(
      app,
      'resp-child-invalid-fmt',
    );

    const response = await request(app)
      .post('/auth/child/register')
      .set('Authorization', `Bearer ${respToken}`)
      .field('name', 'Criança Formato Inválido')
      .field('username', 'crianca_invalid_fmt')
      .field('recoveryEmail', 'invalidfmt@example.com')
      .attach('photo', INVALID_FORMAT_BUFFER, {
        filename: 'documento.txt',
        contentType: 'text/plain',
      });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe('INVALID_INPUT');

    const childInDb = await prisma.child.findUnique({
      where: { username: 'crianca_invalid_fmt' },
    });
    expect(childInDb).toBeNull();
  });

  it('deve rejeitar cadastro de criança com arquivo de imagem acima de 5 MB (400)', async () => {
    const { token: respToken } = await createAndLoginResponsible(
      app,
      'resp-child-oversized',
    );

    const response = await request(app)
      .post('/auth/child/register')
      .set('Authorization', `Bearer ${respToken}`)
      .field('name', 'Criança Arquivo Grande')
      .field('username', 'crianca_oversized')
      .field('recoveryEmail', 'oversized@example.com')
      .attach('photo', OVERSIZED_IMAGE_BUFFER, {
        filename: 'foto_grande.png',
        contentType: 'image/png',
      });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe('INVALID_INPUT');

    const childInDb = await prisma.child.findUnique({
      where: { username: 'crianca_oversized' },
    });
    expect(childInDb).toBeNull();
  });

  it('não deve deixar arquivos órfãos se cadastro falhar por username duplicado com foto', async () => {
    const { token: respToken } = await createAndLoginResponsible(
      app,
      'resp-child-dup',
    );

    const username = 'crianca_duplicada_foto';
    await request(app)
      .post('/auth/child/register')
      .set('Authorization', `Bearer ${respToken}`)
      .send({
        name: 'Primeira Criança',
        username,
        recoveryEmail: 'primeira@example.com',
      });

    const filesCountBefore = await prisma.file.count();

    const response = await request(app)
      .post('/auth/child/register')
      .set('Authorization', `Bearer ${respToken}`)
      .field('name', 'Segunda Criança Tentativa')
      .field('username', username)
      .field('recoveryEmail', 'segunda@example.com')
      .attach('photo', VALID_PNG_BUFFER, {
        filename: 'child.png',
        contentType: 'image/png',
      });

    expect(response.status).toBe(409);

    const filesCountAfter = await prisma.file.count();
    expect(filesCountAfter).toBe(filesCountBefore);
  });

  it('deve descartar arquivo no armazenamento se a persistência no banco falhar durante cadastro', async () => {
    const { token: respToken } = await createAndLoginResponsible(
      app,
      'resp-child-db-fail',
    );

    const username = 'crianca_db_fail';

    jest
      .spyOn(prisma.child, 'create')
      .mockRejectedValueOnce(
        new Error('Erro simulado ao criar criança no banco'),
      );

    const filesCountBefore = await prisma.file.count();

    const response = await request(app)
      .post('/auth/child/register')
      .set('Authorization', `Bearer ${respToken}`)
      .field('name', 'Criança Erro Banco')
      .field('username', username)
      .field('recoveryEmail', 'dbfail@example.com')
      .attach('photo', VALID_PNG_BUFFER, {
        filename: 'avatar.png',
        contentType: 'image/png',
      });

    expect(response.status).toBe(500);

    const filesCountAfter = await prisma.file.count();
    expect(filesCountAfter).toBe(filesCountBefore);

    const childInDb = await prisma.child.findUnique({ where: { username } });
    expect(childInDb).toBeNull();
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
