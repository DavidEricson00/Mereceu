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

describe('Auth - Responsible', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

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
    expect(response.body.data.photoUrl).toBeNull();
  });

  it('deve cadastrar responsável com foto PNG válida via multipart/form-data', async () => {
    const email = 'resp.comfoto.png@example.com';
    const response = await request(app)
      .post('/auth/responsible/register')
      .field('name', 'Responsável Foto PNG')
      .field('email', email)
      .field('password', '123456')
      .attach('photo', VALID_PNG_BUFFER, {
        filename: 'avatar.png',
        contentType: 'image/png',
      });

    expect(response.status).toBe(201);
    expect(response.body.data.photoUrl).toBeDefined();
    expect(typeof response.body.data.photoUrl).toBe('string');

    const userInDb = await prisma.responsible.findUnique({
      where: { email },
      include: { photo: true },
    });
    expect(userInDb?.photoFileId).toBeDefined();
    expect(userInDb?.photo).not.toBeNull();
    expect(userInDb?.photo?.mimeType).toBe('image/png');
    expect(userInDb?.photo?.storageKey).toMatch(
      /^profiles\/responsibles\/.+\.png$/,
    );

    const existsInS3 = await checkS3ObjectExists(userInDb!.photo!.storageKey);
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

  it('deve cadastrar responsável com foto WebP válida', async () => {
    const email = 'resp.comfoto.webp@example.com';
    const response = await request(app)
      .post('/auth/responsible/register')
      .field('name', 'Responsável Foto WebP')
      .field('email', email)
      .field('password', '123456')
      .attach('photo', VALID_WEBP_BUFFER, {
        filename: 'avatar.webp',
        contentType: 'image/webp',
      });

    expect(response.status).toBe(201);
    expect(response.body.data.photoUrl).toBeTruthy();

    const userInDb = await prisma.responsible.findUnique({
      where: { email },
      include: { photo: true },
    });
    expect(userInDb?.photo?.mimeType).toBe('image/webp');
    expect(userInDb?.photo?.storageKey).toMatch(
      /^profiles\/responsibles\/.+\.webp$/,
    );
    expect(await checkS3ObjectExists(userInDb!.photo!.storageKey)).toBe(true);
  });

  it('deve rejeitar cadastro com formato de imagem não permitido (ex.: text/plain)', async () => {
    const email = 'resp.invalid.format@example.com';
    const response = await request(app)
      .post('/auth/responsible/register')
      .field('name', 'Responsável Formato Inválido')
      .field('email', email)
      .field('password', '123456')
      .attach('photo', INVALID_FORMAT_BUFFER, {
        filename: 'documento.txt',
        contentType: 'text/plain',
      });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe('INVALID_INPUT');

    const userInDb = await prisma.responsible.findUnique({ where: { email } });
    expect(userInDb).toBeNull();
  });

  it('deve rejeitar cadastro com arquivo de imagem acima de 5 MB', async () => {
    const email = 'resp.oversized@example.com';
    const response = await request(app)
      .post('/auth/responsible/register')
      .field('name', 'Responsável Arquivo Grande')
      .field('email', email)
      .field('password', '123456')
      .attach('photo', OVERSIZED_IMAGE_BUFFER, {
        filename: 'foto_grande.png',
        contentType: 'image/png',
      });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe('INVALID_INPUT');

    const userInDb = await prisma.responsible.findUnique({ where: { email } });
    expect(userInDb).toBeNull();
  });

  it('não deve deixar arquivos órfãos se cadastro falhar por email duplicado com foto', async () => {
    const email = 'resp.duplicado.foto@example.com';
    await request(app).post('/auth/responsible/register').send({
      name: 'Primeiro',
      email,
      password: 'password123',
    });

    const filesCountBefore = await prisma.file.count();

    const response = await request(app)
      .post('/auth/responsible/register')
      .field('name', 'Segundo Tentativa')
      .field('email', email)
      .field('password', 'password123')
      .attach('photo', VALID_PNG_BUFFER, {
        filename: 'avatar.png',
        contentType: 'image/png',
      });

    expect(response.status).toBe(409);

    const filesCountAfter = await prisma.file.count();
    expect(filesCountAfter).toBe(filesCountBefore);
  });

  it('deve descartar arquivo no armazenamento se a persistência no banco falhar durante cadastro', async () => {
    const email = 'resp.db.fail@example.com';

    jest
      .spyOn(prisma.responsible, 'create')
      .mockRejectedValueOnce(new Error('Erro simulado de banco de dados'));

    const filesCountBefore = await prisma.file.count();

    const response = await request(app)
      .post('/auth/responsible/register')
      .field('name', 'Responsável Erro Banco')
      .field('email', email)
      .field('password', 'password123')
      .attach('photo', VALID_PNG_BUFFER, {
        filename: 'avatar.png',
        contentType: 'image/png',
      });

    expect(response.status).toBe(500);

    const filesCountAfter = await prisma.file.count();
    expect(filesCountAfter).toBe(filesCountBefore);

    const userInDb = await prisma.responsible.findUnique({ where: { email } });
    expect(userInDb).toBeNull();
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
