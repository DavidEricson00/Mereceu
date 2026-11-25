import { randomUUID } from 'node:crypto';

import { jest } from '@jest/globals';
import request from 'supertest';

import app from '../../../src/app.js';
import prisma from '../../../src/config/prisma.js';
import { TASK_CATEGORIES } from '../../../src/constants/enums.js';
import {
  checkS3ObjectExists,
  INVALID_FORMAT_BUFFER,
  listS3Objects,
  OVERSIZED_IMAGE_BUFFER,
  parsePresignedUrl,
  VALID_JPEG_BUFFER,
  VALID_PNG_BUFFER,
  VALID_WEBP_BUFFER,
} from '../../utils/image-helpers.js';
import {
  createAndLoginChild,
  createAndLoginResponsible,
} from '../../utils/test-helpers.js';

let sequence = 0;

function unique(label: string) {
  sequence += 1;

  return `task-${label}-${sequence}`;
}

function bearer(token: string) {
  return `Bearer ${token}`;
}

function tasksPath(familyId: string) {
  return `/family/${familyId}/tasks`;
}

function taskPath(familyId: string, taskId: string) {
  return `/family/${familyId}/tasks/${taskId}`;
}

async function setupFamily(name = 'Família Tarefas') {
  const admin = await createAndLoginResponsible(app, unique('admin'));

  const response = await request(app)
    .post('/family')
    .set('Authorization', bearer(admin.token))
    .send({ name });

  return {
    admin,
    familyId: response.body.data.id as string,
    inviteCode: response.body.data.inviteCode as string,
  };
}

async function addMember(inviteCode: string) {
  const member = await createAndLoginResponsible(app, unique('member'));

  await request(app)
    .post('/family/join')
    .set('Authorization', bearer(member.token))
    .send({ inviteCode });

  return member;
}

async function addChild(adminToken: string, familyId: string) {
  const child = await createAndLoginChild(app, unique('child'));

  await request(app)
    .post(`/family/${familyId}/children`)
    .set('Authorization', bearer(adminToken))
    .send({ username: child.username });

  return child;
}

function createTask(
  token: string,
  familyId: string,
  overrides: Record<string, unknown> = {},
) {
  return request(app)
    .post(tasksPath(familyId))
    .set('Authorization', bearer(token))
    .send({
      title: 'Arrumar o quarto',
      category: 'ORGANIZACAO',
      points: 10,
      ...overrides,
    });
}

function createTaskWithImage(
  token: string,
  familyId: string,
  buffer: Buffer = VALID_PNG_BUFFER,
  contentType = 'image/png',
  filename = 'tarefa.png',
) {
  return request(app)
    .post(tasksPath(familyId))
    .set('Authorization', bearer(token))
    .field('title', 'Tarefa com imagem')
    .field('category', 'LEITURA')
    .field('points', '15')
    .attach('image', buffer, { filename, contentType });
}

function patchTask(
  token: string,
  familyId: string,
  taskId: string,
  body: Record<string, unknown>,
) {
  return request(app)
    .patch(taskPath(familyId, taskId))
    .set('Authorization', bearer(token))
    .send(body);
}

function patchTaskWithImage(
  token: string,
  familyId: string,
  taskId: string,
  buffer: Buffer = VALID_JPEG_BUFFER,
  contentType = 'image/jpeg',
  filename = 'nova.jpg',
) {
  return request(app)
    .patch(taskPath(familyId, taskId))
    .set('Authorization', bearer(token))
    .attach('image', buffer, { filename, contentType });
}

function patchTaskMultipart(token: string, familyId: string, taskId: string) {
  return request(app)
    .patch(taskPath(familyId, taskId))
    .set('Authorization', bearer(token));
}

function getTask(token: string, familyId: string, taskId: string) {
  return request(app)
    .get(taskPath(familyId, taskId))
    .set('Authorization', bearer(token));
}

function deleteTask(token: string, familyId: string, taskId: string) {
  return request(app)
    .delete(taskPath(familyId, taskId))
    .set('Authorization', bearer(token));
}

function getFamily(token: string, familyId: string) {
  return request(app)
    .get(`/family/${familyId}`)
    .set('Authorization', bearer(token));
}

async function findStoredImage(taskId: string) {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    select: { image: { select: { id: true, storageKey: true } } },
  });

  return task?.image ?? null;
}

async function createLibraryImage(name = 'Escovar os dentes') {
  const file = await prisma.file.create({
    data: {
      storageKey: `library/${randomUUID()}.png`,
      mimeType: 'image/png',
      size: VALID_PNG_BUFFER.length,
    },
  });

  return prisma.libraryImage.create({
    data: { fileId: file.id, name },
  });
}

async function countTaskImages() {
  return (await listS3Objects('tasks/images')).length;
}

async function countTasks(familyId: string) {
  return prisma.task.count({ where: { familyId } });
}

function expectClientError(status: number) {
  expect(status).toBeGreaterThanOrEqual(400);
  expect(status).toBeLessThan(500);
}

describe('Task', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Criação', () => {
    it('deve criar uma tarefa como administrador da família', async () => {
      const { admin, familyId } = await setupFamily();

      const response = await createTask(admin.token, familyId);

      expect(response.status).toBe(201);
      expect(response.body.data.id).toBeDefined();
      expect(response.body.data).toMatchObject({
        familyId,
        title: 'Arrumar o quarto',
        category: 'ORGANIZACAO',
        points: 10,
        status: 'PENDENTE',
        requiredProof: false,
        description: null,
        dueDate: null,
        imageUrl: null,
        libraryImage: null,
      });
    });

    it('deve criar uma tarefa como responsável comum da família', async () => {
      const { familyId, inviteCode } = await setupFamily();
      const member = await addMember(inviteCode);

      const response = await createTask(member.token, familyId);

      expect(response.status).toBe(201);
      expect(response.body.data.familyId).toBe(familyId);
    });

    it('deve salvar os campos opcionais informados', async () => {
      const { admin, familyId } = await setupFamily();
      const dueDate = '2030-05-20T12:00:00.000Z';

      const response = await createTask(admin.token, familyId, {
        description: 'Guardar os brinquedos e arrumar a cama.',
        dueDate,
        requiredProof: true,
      });

      expect(response.status).toBe(201);
      expect(response.body.data.description).toBe(
        'Guardar os brinquedos e arrumar a cama.',
      );
      expect(response.body.data.requiredProof).toBe(true);
      expect(new Date(response.body.data.dueDate).toISOString()).toBe(dueDate);
    });

    it('deve remover espaços extras do título', async () => {
      const { admin, familyId } = await setupFamily();

      const response = await createTask(admin.token, familyId, {
        title: '   Lavar a louça   ',
      });

      expect(response.status).toBe(201);
      expect(response.body.data.title).toBe('Lavar a louça');
    });

    it('deve aceitar título com acentos e emoji', async () => {
      const { admin, familyId } = await setupFamily();

      const response = await createTask(admin.token, familyId, {
        title: 'Ação de limpeza 🧹',
      });

      expect(response.status).toBe(201);
      expect(response.body.data.title).toBe('Ação de limpeza 🧹');
    });

    it.each(TASK_CATEGORIES)(
      'deve aceitar a categoria %s',
      async (category) => {
        const { admin, familyId } = await setupFamily();

        const response = await createTask(admin.token, familyId, { category });

        expect(response.status).toBe(201);
        expect(response.body.data.category).toBe(category);
      },
    );

    it('deve aceitar os valores limite de título, descrição e pontos', async () => {
      const { admin, familyId } = await setupFamily();

      const response = await createTask(admin.token, familyId, {
        title: 'a'.repeat(100),
        description: 'b'.repeat(500),
        points: 1,
      });

      expect(response.status).toBe(201);
      expect(response.body.data.title).toHaveLength(100);
      expect(response.body.data.description).toHaveLength(500);
      expect(response.body.data.points).toBe(1);
    });

    it('deve transformar dueDate vazia em null', async () => {
      const { admin, familyId } = await setupFamily();

      const response = await createTask(admin.token, familyId, {
        dueDate: '',
      });

      expect(response.status).toBe(201);
      expect(response.body.data.dueDate).toBeNull();
    });

    it('deve ignorar o status enviado na criação', async () => {
      const { admin, familyId } = await setupFamily();

      const response = await createTask(admin.token, familyId, {
        status: 'APROVADA',
      });

      expect(response.status).toBe(201);
      expect(response.body.data.status).toBe('PENDENTE');
    });

    it('deve usar a família da URL e ignorar familyId enviado no corpo', async () => {
      const familyA = await setupFamily('Família A');
      const familyB = await setupFamily('Família B');

      const response = await createTask(familyA.admin.token, familyA.familyId, {
        familyId: familyB.familyId,
      });

      expect(response.status).toBe(201);
      expect(response.body.data.familyId).toBe(familyA.familyId);
      expect(await countTasks(familyB.familyId)).toBe(0);
    });

    it('deve exibir a tarefa criada nos detalhes da família', async () => {
      const { admin, familyId } = await setupFamily();

      const created = await createTask(admin.token, familyId);
      const family = await getFamily(admin.token, familyId);

      expect(family.status).toBe(200);
      expect(
        family.body.data.tasks.map((task: { id: string }) => task.id),
      ).toContain(created.body.data.id);
    });

    it('deve impedir criança de criar tarefa', async () => {
      const { admin, familyId } = await setupFamily();
      const child = await addChild(admin.token, familyId);

      const response = await createTask(child.token, familyId);

      expect(response.status).toBe(403);
      expect(await countTasks(familyId)).toBe(0);
    });

    it('deve rejeitar criação sem autenticação', async () => {
      const { familyId } = await setupFamily();

      const response = await request(app).post(tasksPath(familyId)).send({
        title: 'Arrumar o quarto',
        category: 'ORGANIZACAO',
        points: 10,
      });

      expect(response.status).toBe(401);
    });

    it('deve impedir responsável que não é da família de criar tarefa', async () => {
      const { familyId } = await setupFamily();
      const outsider = await createAndLoginResponsible(app, unique('outsider'));

      const response = await createTask(outsider.token, familyId);

      expect(response.status).toBe(403);
      expect(await countTasks(familyId)).toBe(0);
    });

    it('deve impedir criação em família inexistente', async () => {
      const responsible = await createAndLoginResponsible(
        app,
        unique('no-family'),
      );

      const response = await createTask(responsible.token, randomUUID());

      expect(response.status).toBe(403);
    });

    it('deve impedir criação em família da qual o responsável não participa mesmo participando de outra', async () => {
      const familyA = await setupFamily('Família A');
      const familyB = await setupFamily('Família B');

      const response = await createTask(familyA.admin.token, familyB.familyId);

      expect(response.status).toBe(403);
      expect(await countTasks(familyB.familyId)).toBe(0);
    });

    it('deve rejeitar familyId inválido na URL', async () => {
      const { admin } = await setupFamily();

      const response = await createTask(admin.token, 'nao-e-uuid');

      expect(response.status).toBe(400);
    });

    it.each([
      ['título ausente', { title: undefined }],
      ['título vazio', { title: '' }],
      ['título só com espaços', { title: '   ' }],
      ['título com mais de 100 caracteres', { title: 'a'.repeat(101) }],
      [
        'descrição com mais de 500 caracteres',
        { description: 'a'.repeat(501) },
      ],
      ['categoria ausente', { category: undefined }],
      ['categoria inválida', { category: 'INEXISTENTE' }],
      ['pontos ausentes', { points: undefined }],
      ['pontos zero', { points: 0 }],
      ['pontos negativos', { points: -5 }],
      ['pontos decimais', { points: 1.5 }],
      ['pontos não numéricos', { points: 'abc' }],
      ['data de entrega inválida', { dueDate: 'data-invalida' }],
      ['requiredProof inválido', { requiredProof: 'talvez' }],
      ['libraryImageId inválido', { libraryImageId: 'nao-e-uuid' }],
    ])('deve rejeitar criação com %s', async (_label, overrides) => {
      const { admin, familyId } = await setupFamily();

      const response = await createTask(admin.token, familyId, overrides);

      expect(response.status).toBe(400);
      expect(await countTasks(familyId)).toBe(0);
    });
  });

  describe('Imagem na criação', () => {
    it.each([
      ['PNG', VALID_PNG_BUFFER, 'image/png', 'png'],
      ['JPEG', VALID_JPEG_BUFFER, 'image/jpeg', 'jpg'],
      ['WebP', VALID_WEBP_BUFFER, 'image/webp', 'webp'],
    ])(
      'deve criar tarefa com imagem %s e retornar URL assinada',
      async (_label, buffer, contentType, extension) => {
        const { admin, familyId } = await setupFamily();

        const response = await createTaskWithImage(
          admin.token,
          familyId,
          buffer,
          contentType,
          `tarefa.${extension}`,
        );

        expect(response.status).toBe(201);
        expect(response.body.data.libraryImage).toBeNull();
        expect(typeof response.body.data.imageUrl).toBe('string');

        const { expiresIn, hasSignature } = parsePresignedUrl(
          response.body.data.imageUrl,
        );

        expect(expiresIn).toBe(3600);
        expect(hasSignature).toBe(true);

        const stored = await findStoredImage(response.body.data.id);

        expect(stored).not.toBeNull();
        expect(stored!.storageKey.startsWith('tasks/images/')).toBe(true);
        expect(stored!.storageKey.endsWith(`.${extension}`)).toBe(true);
        expect(await checkS3ObjectExists(stored!.storageKey)).toBe(true);

        const download = await fetch(response.body.data.imageUrl);

        expect(download.status).toBe(200);
        expect(Buffer.from(await download.arrayBuffer()).equals(buffer)).toBe(
          true,
        );
      },
    );

    it('deve converter os campos do formulário multipart', async () => {
      const { admin, familyId } = await setupFamily();

      const response = await createTaskWithImage(admin.token, familyId)
        .field('requiredProof', 'true')
        .field('dueDate', '2030-01-15T10:00:00.000Z')
        .field('description', 'Ler um capítulo');

      expect(response.status).toBe(201);
      expect(response.body.data.familyId).toBe(familyId);
      expect(response.body.data.points).toBe(15);
      expect(response.body.data.requiredProof).toBe(true);
      expect(response.body.data.description).toBe('Ler um capítulo');
      expect(new Date(response.body.data.dueDate).toISOString()).toBe(
        '2030-01-15T10:00:00.000Z',
      );
    });

    it('deve interpretar requiredProof "false" do formulário como falso', async () => {
      const { admin, familyId } = await setupFamily();

      const response = await createTaskWithImage(admin.token, familyId).field(
        'requiredProof',
        'false',
      );

      expect(response.status).toBe(201);
      expect(response.body.data.requiredProof).toBe(false);
    });

    it('deve criar tarefa com imagem da biblioteca', async () => {
      const { admin, familyId } = await setupFamily();
      const library = await createLibraryImage('Escovar os dentes');

      const response = await createTask(admin.token, familyId, {
        libraryImageId: library.id,
      });

      expect(response.status).toBe(201);
      expect(response.body.data.libraryImage).toEqual({
        id: library.id,
        name: 'Escovar os dentes',
      });
      expect(typeof response.body.data.imageUrl).toBe('string');
      expect(parsePresignedUrl(response.body.data.imageUrl).hasSignature).toBe(
        true,
      );
      expect(await findStoredImage(response.body.data.id)).toBeNull();
    });

    it('deve rejeitar imagem da biblioteca inexistente', async () => {
      const { admin, familyId } = await setupFamily();

      const response = await createTask(admin.token, familyId, {
        libraryImageId: randomUUID(),
      });

      expect(response.status).toBe(400);
      expect(await countTasks(familyId)).toBe(0);
    });

    it('deve rejeitar imagem enviada junto com imagem da biblioteca', async () => {
      const { admin, familyId } = await setupFamily();
      const library = await createLibraryImage();
      const before = await countTaskImages();

      const response = await createTaskWithImage(admin.token, familyId).field(
        'libraryImageId',
        library.id,
      );

      expect(response.status).toBe(400);
      expect(await countTaskImages()).toBe(before);
      expect(await countTasks(familyId)).toBe(0);
    });

    it('deve rejeitar arquivo com formato inválido sem criar a tarefa', async () => {
      const { admin, familyId } = await setupFamily();
      const before = await countTaskImages();

      const response = await createTaskWithImage(
        admin.token,
        familyId,
        INVALID_FORMAT_BUFFER,
        'text/plain',
        'tarefa.txt',
      );

      expectClientError(response.status);
      expect(await countTaskImages()).toBe(before);
      expect(await countTasks(familyId)).toBe(0);
    });

    it('deve rejeitar imagem acima do tamanho máximo sem criar a tarefa', async () => {
      const { admin, familyId } = await setupFamily();
      const before = await countTaskImages();

      const response = await createTaskWithImage(
        admin.token,
        familyId,
        OVERSIZED_IMAGE_BUFFER,
      );

      expectClientError(response.status);
      expect(await countTaskImages()).toBe(before);
      expect(await countTasks(familyId)).toBe(0);
    });

    it('não deve armazenar imagem quando o responsável não pertence à família', async () => {
      const { familyId } = await setupFamily();
      const outsider = await createAndLoginResponsible(
        app,
        unique('outsider-img'),
      );
      const before = await countTaskImages();

      const response = await createTaskWithImage(outsider.token, familyId);

      expect(response.status).toBe(403);
      expect(await countTaskImages()).toBe(before);
    });

    it('não deve armazenar imagem quando os dados da tarefa são inválidos', async () => {
      const { admin, familyId } = await setupFamily();
      const before = await countTaskImages();

      const response = await createTaskWithImage(admin.token, familyId).field(
        'points',
        '0',
      );

      expect(response.status).toBe(400);
      expect(await countTaskImages()).toBe(before);
      expect(await countTasks(familyId)).toBe(0);
    });

    it('deve descartar a imagem enviada se a criação da tarefa falhar', async () => {
      const { admin, familyId } = await setupFamily();
      const filesBefore = await prisma.file.count();
      const imagesBefore = await countTaskImages();

      jest
        .spyOn(prisma.task, 'create')
        .mockRejectedValueOnce(new Error('Falha simulada na criação'));

      const response = await createTaskWithImage(admin.token, familyId);

      expect(response.status).toBe(500);
      expect(await prisma.file.count()).toBe(filesBefore);
      expect(await countTaskImages()).toBe(imagesBefore);
      expect(await countTasks(familyId)).toBe(0);
    });
  });

  describe('Consulta por ID', () => {
    it('deve permitir que o administrador busque a tarefa', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createTask(admin.token, familyId);

      const response = await getTask(
        admin.token,
        familyId,
        created.body.data.id,
      );

      expect(response.status).toBe(200);
      expect(response.body.data).toMatchObject({
        id: created.body.data.id,
        familyId,
        title: 'Arrumar o quarto',
        points: 10,
      });
    });

    it('deve permitir que um responsável comum da família busque a tarefa', async () => {
      const { admin, familyId, inviteCode } = await setupFamily();
      const member = await addMember(inviteCode);
      const created = await createTask(admin.token, familyId);

      const response = await getTask(
        member.token,
        familyId,
        created.body.data.id,
      );

      expect(response.status).toBe(200);
      expect(response.body.data.id).toBe(created.body.data.id);
    });

    it('deve permitir que uma criança da família busque a tarefa', async () => {
      const { admin, familyId } = await setupFamily();
      const child = await addChild(admin.token, familyId);
      const created = await createTask(admin.token, familyId);

      const response = await getTask(
        child.token,
        familyId,
        created.body.data.id,
      );

      expect(response.status).toBe(200);
      expect(response.body.data.id).toBe(created.body.data.id);
    });

    it('deve retornar a URL da imagem para a criança da família', async () => {
      const { admin, familyId } = await setupFamily();
      const child = await addChild(admin.token, familyId);
      const created = await createTaskWithImage(admin.token, familyId);

      const response = await getTask(
        child.token,
        familyId,
        created.body.data.id,
      );

      expect(response.status).toBe(200);
      expect(typeof response.body.data.imageUrl).toBe('string');
      expect(parsePresignedUrl(response.body.data.imageUrl).hasSignature).toBe(
        true,
      );
    });

    it('deve retornar imageUrl nula quando não há imagem', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createTask(admin.token, familyId);

      const response = await getTask(
        admin.token,
        familyId,
        created.body.data.id,
      );

      expect(response.body.data.imageUrl).toBeNull();
      expect(response.body.data.libraryImage).toBeNull();
    });

    it('deve retornar a imagem da biblioteca quando não há imagem própria', async () => {
      const { admin, familyId } = await setupFamily();
      const library = await createLibraryImage('Fazer a lição');
      const created = await createTask(admin.token, familyId, {
        libraryImageId: library.id,
      });

      const response = await getTask(
        admin.token,
        familyId,
        created.body.data.id,
      );

      expect(response.status).toBe(200);
      expect(response.body.data.libraryImage).toEqual({
        id: library.id,
        name: 'Fazer a lição',
      });
      expect(typeof response.body.data.imageUrl).toBe('string');
    });

    it('não deve expor dados internos de armazenamento', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createTaskWithImage(admin.token, familyId);

      const response = await getTask(
        admin.token,
        familyId,
        created.body.data.id,
      );
      const serialized = JSON.stringify(response.body);

      expect(response.body.data).not.toHaveProperty('image');
      expect(response.body.data).not.toHaveProperty('imageFileId');
      expect(serialized).not.toContain('storageKey');
    });

    it('deve impedir responsável de fora da família de buscar a tarefa', async () => {
      const { admin, familyId } = await setupFamily();
      const outsider = await createAndLoginResponsible(
        app,
        unique('outsider-get'),
      );
      const created = await createTask(admin.token, familyId);

      const response = await getTask(
        outsider.token,
        familyId,
        created.body.data.id,
      );

      expect(response.status).toBe(403);
    });

    it('deve retornar 404 para criança de fora da família', async () => {
      const { admin, familyId } = await setupFamily();
      const outsiderChild = await createAndLoginChild(
        app,
        unique('c-out'),
      );
      const created = await createTask(admin.token, familyId);

      const response = await getTask(
        outsiderChild.token,
        familyId,
        created.body.data.id,
      );

      expect(response.status).toBe(404);
    });

    it('deve retornar 404 para tarefa inexistente', async () => {
      const { admin, familyId } = await setupFamily();

      const response = await getTask(admin.token, familyId, randomUUID());

      expect(response.status).toBe(404);
    });

    it('deve retornar 404 para tarefa de outra família', async () => {
      const familyA = await setupFamily('Família A');
      const familyB = await setupFamily('Família B');
      const taskB = await createTask(familyB.admin.token, familyB.familyId);

      const response = await getTask(
        familyA.admin.token,
        familyA.familyId,
        taskB.body.data.id,
      );

      expect(response.status).toBe(404);
    });

    it('deve retornar 403 ao usar o ID da família alheia na URL', async () => {
      const familyA = await setupFamily('Família A');
      const familyB = await setupFamily('Família B');
      const taskB = await createTask(familyB.admin.token, familyB.familyId);

      const response = await getTask(
        familyA.admin.token,
        familyB.familyId,
        taskB.body.data.id,
      );

      expect(response.status).toBe(403);
    });

    it('deve rejeitar IDs inválidos', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createTask(admin.token, familyId);

      const invalidTask = await getTask(admin.token, familyId, 'nao-e-uuid');
      const invalidFamily = await getTask(
        admin.token,
        'nao-e-uuid',
        created.body.data.id,
      );

      expect(invalidTask.status).toBe(400);
      expect(invalidFamily.status).toBe(400);
    });

    it('deve rejeitar consulta sem autenticação', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createTask(admin.token, familyId);

      const response = await request(app).get(
        taskPath(familyId, created.body.data.id),
      );

      expect(response.status).toBe(401);
    });
  });

  describe('Atualização', () => {
    it('deve atualizar os campos da tarefa como administrador', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createTask(admin.token, familyId);

      const response = await patchTask(
        admin.token,
        familyId,
        created.body.data.id,
        {
          title: 'Arrumar a cama',
          description: 'Trocar o lençol também',
          category: 'LIMPEZA',
          points: 25,
          requiredProof: true,
          dueDate: '2031-03-10T09:00:00.000Z',
        },
      );

      expect(response.status).toBe(200);
      expect(response.body.data).toMatchObject({
        id: created.body.data.id,
        familyId,
        title: 'Arrumar a cama',
        description: 'Trocar o lençol também',
        category: 'LIMPEZA',
        points: 25,
        requiredProof: true,
      });
      expect(new Date(response.body.data.dueDate).toISOString()).toBe(
        '2031-03-10T09:00:00.000Z',
      );
    });

    it('deve permitir que responsável comum atualize a tarefa', async () => {
      const { admin, familyId, inviteCode } = await setupFamily();
      const member = await addMember(inviteCode);
      const created = await createTask(admin.token, familyId);

      const response = await patchTask(
        member.token,
        familyId,
        created.body.data.id,
        { title: 'Alterada pelo membro' },
      );

      expect(response.status).toBe(200);
      expect(response.body.data.title).toBe('Alterada pelo membro');
    });

    it('deve atualizar apenas os campos enviados', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createTask(admin.token, familyId, {
        description: 'Descrição original',
        requiredProof: true,
      });

      const response = await patchTask(
        admin.token,
        familyId,
        created.body.data.id,
        { points: 99 },
      );

      expect(response.status).toBe(200);
      expect(response.body.data).toMatchObject({
        title: 'Arrumar o quarto',
        description: 'Descrição original',
        category: 'ORGANIZACAO',
        requiredProof: true,
        points: 99,
      });
    });

    it('deve atualizar o status da tarefa', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createTask(admin.token, familyId);

      const response = await patchTask(
        admin.token,
        familyId,
        created.body.data.id,
        { status: 'EM_ANDAMENTO' },
      );

      expect(response.status).toBe(200);
      expect(response.body.data.status).toBe('EM_ANDAMENTO');
    });

    it('deve permitir limpar a descrição com null', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createTask(admin.token, familyId, {
        description: 'Será removida',
      });

      const response = await patchTask(
        admin.token,
        familyId,
        created.body.data.id,
        { description: null },
      );

      expect(response.status).toBe(200);
      expect(response.body.data.description).toBeNull();
    });

    it('deve permitir limpar a data de entrega com null', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createTask(admin.token, familyId, {
        dueDate: '2030-05-20T12:00:00.000Z',
      });

      const response = await patchTask(
        admin.token,
        familyId,
        created.body.data.id,
        { dueDate: null },
      );

      expect(response.status).toBe(200);
      expect(response.body.data.dueDate).toBeNull();
    });

    it('deve permitir desligar a exigência de comprovação', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createTask(admin.token, familyId, {
        requiredProof: true,
      });

      const response = await patchTask(
        admin.token,
        familyId,
        created.body.data.id,
        { requiredProof: false },
      );

      expect(response.status).toBe(200);
      expect(response.body.data.requiredProof).toBe(false);
    });

    it('deve aceitar campos numéricos e booleanos no multipart', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createTask(admin.token, familyId);

      const response = await patchTaskMultipart(
        admin.token,
        familyId,
        created.body.data.id,
      )
        .field('points', '42')
        .field('requiredProof', 'true')
        .field('status', 'EM_ANALISE');

      expect(response.status).toBe(200);
      expect(response.body.data.points).toBe(42);
      expect(response.body.data.requiredProof).toBe(true);
      expect(response.body.data.status).toBe('EM_ANALISE');
    });

    it('deve persistir a atualização', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createTask(admin.token, familyId);

      await patchTask(admin.token, familyId, created.body.data.id, {
        title: 'Título persistido',
      });

      const response = await getTask(
        admin.token,
        familyId,
        created.body.data.id,
      );

      expect(response.body.data.title).toBe('Título persistido');
    });

    it('deve rejeitar atualização sem nenhum campo', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createTask(admin.token, familyId);

      const response = await patchTask(
        admin.token,
        familyId,
        created.body.data.id,
        {},
      );

      expect(response.status).toBe(400);
    });

    it.each([
      ['título vazio', { title: '' }],
      ['título com mais de 100 caracteres', { title: 'a'.repeat(101) }],
      [
        'descrição com mais de 500 caracteres',
        { description: 'a'.repeat(501) },
      ],
      ['categoria inválida', { category: 'INEXISTENTE' }],
      ['pontos zero', { points: 0 }],
      ['pontos decimais', { points: 2.5 }],
      ['status inválido', { status: 'CONCLUIDA' }],
      ['data de entrega inválida', { dueDate: 'data-invalida' }],
      ['requiredProof inválido', { requiredProof: 'talvez' }],
      ['libraryImageId inválido', { libraryImageId: 'nao-e-uuid' }],
      ['removeImage inválido', { removeImage: 'talvez' }],
    ])('deve rejeitar atualização com %s', async (_label, body) => {
      const { admin, familyId } = await setupFamily();
      const created = await createTask(admin.token, familyId);

      const response = await patchTask(
        admin.token,
        familyId,
        created.body.data.id,
        body,
      );

      expect(response.status).toBe(400);
    });

    it('não deve alterar a tarefa quando a validação falha', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createTask(admin.token, familyId);

      await patchTask(admin.token, familyId, created.body.data.id, {
        title: 'Não deve salvar',
        points: 0,
      });

      const response = await getTask(
        admin.token,
        familyId,
        created.body.data.id,
      );

      expect(response.body.data.title).toBe('Arrumar o quarto');
      expect(response.body.data.points).toBe(10);
    });

    it('não deve permitir mover a tarefa para outra família pelo body', async () => {
      const { admin, familyId } = await setupFamily();
      const otherFamily = await request(app)
        .post('/family')
        .set('Authorization', bearer(admin.token))
        .send({ name: 'Outra Família' });
      const created = await createTask(admin.token, familyId);

      await patchTask(admin.token, familyId, created.body.data.id, {
        familyId: otherFamily.body.data.id,
        title: 'Tentativa de mover',
      });

      const response = await getTask(
        admin.token,
        familyId,
        created.body.data.id,
      );

      expect(response.body.data.familyId).toBe(familyId);
      expect(response.body.data.title).toBe('Tentativa de mover');
    });

    it('deve impedir criança de atualizar tarefa', async () => {
      const { admin, familyId } = await setupFamily();
      const child = await addChild(admin.token, familyId);
      const created = await createTask(admin.token, familyId);

      const response = await patchTask(
        child.token,
        familyId,
        created.body.data.id,
        { title: 'Alterada pela criança' },
      );

      expect(response.status).toBe(403);

      const unchanged = await getTask(
        admin.token,
        familyId,
        created.body.data.id,
      );

      expect(unchanged.body.data.title).toBe('Arrumar o quarto');
    });

    it('deve impedir responsável de fora da família de atualizar a tarefa', async () => {
      const { admin, familyId } = await setupFamily();
      const outsider = await createAndLoginResponsible(
        app,
        unique('outsider-patch'),
      );
      const created = await createTask(admin.token, familyId);

      const response = await patchTask(
        outsider.token,
        familyId,
        created.body.data.id,
        { title: 'Invasão' },
      );

      expect(response.status).toBe(403);

      const unchanged = await getTask(
        admin.token,
        familyId,
        created.body.data.id,
      );

      expect(unchanged.body.data.title).toBe('Arrumar o quarto');
    });

    it('deve retornar 404 ao atualizar tarefa inexistente', async () => {
      const { admin, familyId } = await setupFamily();

      const response = await patchTask(admin.token, familyId, randomUUID(), {
        title: 'Inexistente',
      });

      expect(response.status).toBe(404);
    });

    it('deve retornar 404 ao atualizar tarefa de outra família', async () => {
      const familyA = await setupFamily('Família A');
      const familyB = await setupFamily('Família B');
      const taskB = await createTask(familyB.admin.token, familyB.familyId);

      const response = await patchTask(
        familyA.admin.token,
        familyA.familyId,
        taskB.body.data.id,
        { title: 'Invasão' },
      );

      expect(response.status).toBe(404);

      const intact = await getTask(
        familyB.admin.token,
        familyB.familyId,
        taskB.body.data.id,
      );

      expect(intact.body.data.title).toBe('Arrumar o quarto');
    });

    it('deve rejeitar IDs inválidos na atualização', async () => {
      const { admin, familyId } = await setupFamily();

      const invalidTask = await patchTask(admin.token, familyId, 'nao-e-uuid', {
        title: 'Inválido',
      });
      const invalidFamily = await patchTask(
        admin.token,
        'nao-e-uuid',
        randomUUID(),
        { title: 'Inválido' },
      );

      expect(invalidTask.status).toBe(400);
      expect(invalidFamily.status).toBe(400);
    });

    it('deve rejeitar atualização sem autenticação', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createTask(admin.token, familyId);

      const response = await request(app)
        .patch(taskPath(familyId, created.body.data.id))
        .send({ title: 'Sem token' });

      expect(response.status).toBe(401);
    });
  });

  describe('Imagem na atualização', () => {
    it('deve adicionar imagem a uma tarefa sem imagem', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createTask(admin.token, familyId);
      const before = await countTaskImages();

      const response = await patchTaskWithImage(
        admin.token,
        familyId,
        created.body.data.id,
      );

      expect(response.status).toBe(200);
      expect(typeof response.body.data.imageUrl).toBe('string');
      expect(await countTaskImages()).toBe(before + 1);

      const stored = await findStoredImage(created.body.data.id);

      expect(stored).not.toBeNull();
      expect(await checkS3ObjectExists(stored!.storageKey)).toBe(true);
    });

    it('deve atualizar campos e imagem na mesma requisição', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createTask(admin.token, familyId);

      const response = await patchTaskWithImage(
        admin.token,
        familyId,
        created.body.data.id,
      )
        .field('title', 'Título com imagem nova')
        .field('points', '30');

      expect(response.status).toBe(200);
      expect(response.body.data.title).toBe('Título com imagem nova');
      expect(response.body.data.points).toBe(30);
      expect(typeof response.body.data.imageUrl).toBe('string');
    });

    it('deve substituir a imagem e apagar a anterior do armazenamento', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createTaskWithImage(admin.token, familyId);
      const oldImage = await findStoredImage(created.body.data.id);
      const oldUrl = created.body.data.imageUrl as string;

      const response = await patchTaskWithImage(
        admin.token,
        familyId,
        created.body.data.id,
      );

      expect(response.status).toBe(200);

      const newImage = await findStoredImage(created.body.data.id);

      expect(newImage).not.toBeNull();
      expect(newImage!.storageKey).not.toBe(oldImage!.storageKey);
      expect(await checkS3ObjectExists(newImage!.storageKey)).toBe(true);
      expect(await checkS3ObjectExists(oldImage!.storageKey)).toBe(false);
      expect(
        await prisma.file.findUnique({ where: { id: oldImage!.id } }),
      ).toBeNull();

      expect((await fetch(oldUrl)).status).not.toBe(200);
      expect((await fetch(response.body.data.imageUrl)).status).toBe(200);
    });

    it('deve manter a imagem quando apenas campos de texto são atualizados', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createTaskWithImage(admin.token, familyId);
      const image = await findStoredImage(created.body.data.id);

      const response = await patchTask(
        admin.token,
        familyId,
        created.body.data.id,
        { title: 'Só o título' },
      );

      expect(response.status).toBe(200);
      expect(typeof response.body.data.imageUrl).toBe('string');
      expect((await findStoredImage(created.body.data.id))!.storageKey).toBe(
        image!.storageKey,
      );
      expect(await checkS3ObjectExists(image!.storageKey)).toBe(true);
    });

    it('deve trocar a imagem própria por uma da biblioteca e apagar a própria', async () => {
      const { admin, familyId } = await setupFamily();
      const library = await createLibraryImage('Tomar banho');
      const created = await createTaskWithImage(admin.token, familyId);
      const ownImage = await findStoredImage(created.body.data.id);

      const response = await patchTask(
        admin.token,
        familyId,
        created.body.data.id,
        { libraryImageId: library.id },
      );

      expect(response.status).toBe(200);
      expect(response.body.data.libraryImage).toEqual({
        id: library.id,
        name: 'Tomar banho',
      });
      expect(typeof response.body.data.imageUrl).toBe('string');
      expect(await findStoredImage(created.body.data.id)).toBeNull();
      expect(await checkS3ObjectExists(ownImage!.storageKey)).toBe(false);
    });

    it('deve trocar a imagem da biblioteca por uma imagem própria', async () => {
      const { admin, familyId } = await setupFamily();
      const library = await createLibraryImage();
      const created = await createTask(admin.token, familyId, {
        libraryImageId: library.id,
      });

      const response = await patchTaskWithImage(
        admin.token,
        familyId,
        created.body.data.id,
      );

      expect(response.status).toBe(200);
      expect(response.body.data.libraryImage).toBeNull();
      expect(typeof response.body.data.imageUrl).toBe('string');
      expect(await findStoredImage(created.body.data.id)).not.toBeNull();
      expect(
        await prisma.libraryImage.findUnique({ where: { id: library.id } }),
      ).not.toBeNull();
    });

    it('deve remover o vínculo com a imagem da biblioteca usando null', async () => {
      const { admin, familyId } = await setupFamily();
      const library = await createLibraryImage();
      const created = await createTask(admin.token, familyId, {
        libraryImageId: library.id,
      });

      const response = await patchTask(
        admin.token,
        familyId,
        created.body.data.id,
        { libraryImageId: null },
      );

      expect(response.status).toBe(200);
      expect(response.body.data.libraryImage).toBeNull();
      expect(response.body.data.imageUrl).toBeNull();
    });

    it('deve rejeitar imagem da biblioteca inexistente e manter a imagem atual', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createTaskWithImage(admin.token, familyId);
      const image = await findStoredImage(created.body.data.id);

      const response = await patchTask(
        admin.token,
        familyId,
        created.body.data.id,
        { libraryImageId: randomUUID() },
      );

      expect(response.status).toBe(400);
      expect((await findStoredImage(created.body.data.id))!.storageKey).toBe(
        image!.storageKey,
      );
      expect(await checkS3ObjectExists(image!.storageKey)).toBe(true);
    });

    it('deve remover a imagem própria com removeImage=true', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createTaskWithImage(admin.token, familyId);
      const image = await findStoredImage(created.body.data.id);

      const response = await patchTask(
        admin.token,
        familyId,
        created.body.data.id,
        { removeImage: true },
      );

      expect(response.status).toBe(200);
      expect(response.body.data.imageUrl).toBeNull();
      expect(response.body.data.libraryImage).toBeNull();
      expect(await findStoredImage(created.body.data.id)).toBeNull();
      expect(await checkS3ObjectExists(image!.storageKey)).toBe(false);
      expect(
        await prisma.file.findUnique({ where: { id: image!.id } }),
      ).toBeNull();
    });

    it('deve remover a imagem com removeImage=true no multipart', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createTaskWithImage(admin.token, familyId);
      const image = await findStoredImage(created.body.data.id);

      const response = await patchTaskMultipart(
        admin.token,
        familyId,
        created.body.data.id,
      ).field('removeImage', 'true');

      expect(response.status).toBe(200);
      expect(response.body.data.imageUrl).toBeNull();
      expect(await checkS3ObjectExists(image!.storageKey)).toBe(false);
    });

    it('deve remover o vínculo com a biblioteca com removeImage=true sem apagar a imagem da biblioteca', async () => {
      const { admin, familyId } = await setupFamily();
      const library = await createLibraryImage();
      const created = await createTask(admin.token, familyId, {
        libraryImageId: library.id,
      });

      const response = await patchTask(
        admin.token,
        familyId,
        created.body.data.id,
        { removeImage: true },
      );

      expect(response.status).toBe(200);
      expect(response.body.data.libraryImage).toBeNull();
      expect(response.body.data.imageUrl).toBeNull();
      expect(
        await prisma.libraryImage.findUnique({ where: { id: library.id } }),
      ).not.toBeNull();
      expect(
        await prisma.file.findUnique({ where: { id: library.fileId } }),
      ).not.toBeNull();
    });

    it('deve aceitar removeImage=true em tarefa sem imagem', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createTask(admin.token, familyId);

      const response = await patchTask(
        admin.token,
        familyId,
        created.body.data.id,
        { removeImage: true },
      );

      expect(response.status).toBe(200);
      expect(response.body.data.imageUrl).toBeNull();
    });

    it('não deve remover a imagem com removeImage=false', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createTaskWithImage(admin.token, familyId);
      const image = await findStoredImage(created.body.data.id);

      const response = await patchTask(
        admin.token,
        familyId,
        created.body.data.id,
        { removeImage: false, title: 'Mantém a imagem' },
      );

      expect(response.status).toBe(200);
      expect(typeof response.body.data.imageUrl).toBe('string');
      expect(await checkS3ObjectExists(image!.storageKey)).toBe(true);
    });

    it('deve rejeitar removeImage=true junto com imagem nova e manter a imagem atual', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createTaskWithImage(admin.token, familyId);
      const image = await findStoredImage(created.body.data.id);
      const before = await countTaskImages();

      const response = await patchTaskWithImage(
        admin.token,
        familyId,
        created.body.data.id,
      ).field('removeImage', 'true');

      expect(response.status).toBe(400);
      expect(await countTaskImages()).toBe(before);
      expect((await findStoredImage(created.body.data.id))!.storageKey).toBe(
        image!.storageKey,
      );
      expect(await checkS3ObjectExists(image!.storageKey)).toBe(true);
    });

    it('deve rejeitar removeImage=true junto com libraryImageId e manter a imagem atual', async () => {
      const { admin, familyId } = await setupFamily();
      const library = await createLibraryImage();
      const created = await createTaskWithImage(admin.token, familyId);
      const image = await findStoredImage(created.body.data.id);

      const response = await patchTask(
        admin.token,
        familyId,
        created.body.data.id,
        { removeImage: true, libraryImageId: library.id },
      );

      expect(response.status).toBe(400);
      expect((await findStoredImage(created.body.data.id))!.storageKey).toBe(
        image!.storageKey,
      );
      expect(await checkS3ObjectExists(image!.storageKey)).toBe(true);
    });

    it('deve rejeitar imagem enviada junto com imagem da biblioteca e manter a imagem atual', async () => {
      const { admin, familyId } = await setupFamily();
      const library = await createLibraryImage();
      const created = await createTaskWithImage(admin.token, familyId);
      const image = await findStoredImage(created.body.data.id);
      const before = await countTaskImages();

      const response = await patchTaskWithImage(
        admin.token,
        familyId,
        created.body.data.id,
      ).field('libraryImageId', library.id);

      expect(response.status).toBe(400);
      expect(await countTaskImages()).toBe(before);
      expect((await findStoredImage(created.body.data.id))!.storageKey).toBe(
        image!.storageKey,
      );
      expect(await checkS3ObjectExists(image!.storageKey)).toBe(true);
    });

    it('deve rejeitar arquivo inválido e manter a imagem atual', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createTaskWithImage(admin.token, familyId);
      const image = await findStoredImage(created.body.data.id);
      const before = await countTaskImages();

      const response = await patchTaskWithImage(
        admin.token,
        familyId,
        created.body.data.id,
        INVALID_FORMAT_BUFFER,
        'text/plain',
        'tarefa.txt',
      );

      expectClientError(response.status);
      expect(await countTaskImages()).toBe(before);
      expect((await findStoredImage(created.body.data.id))!.storageKey).toBe(
        image!.storageKey,
      );
      expect(await checkS3ObjectExists(image!.storageKey)).toBe(true);
    });

    it('deve rejeitar imagem acima do tamanho máximo e manter a imagem atual', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createTaskWithImage(admin.token, familyId);
      const image = await findStoredImage(created.body.data.id);
      const before = await countTaskImages();

      const response = await patchTaskWithImage(
        admin.token,
        familyId,
        created.body.data.id,
        OVERSIZED_IMAGE_BUFFER,
        'image/jpeg',
        'grande.jpg',
      );

      expectClientError(response.status);
      expect(await countTaskImages()).toBe(before);
      expect(await checkS3ObjectExists(image!.storageKey)).toBe(true);
    });

    it('não deve armazenar imagem quando o responsável não pertence à família', async () => {
      const { admin, familyId } = await setupFamily();
      const outsider = await createAndLoginResponsible(
        app,
        unique('outsider-patch-img'),
      );
      const created = await createTask(admin.token, familyId);
      const before = await countTaskImages();

      const response = await patchTaskWithImage(
        outsider.token,
        familyId,
        created.body.data.id,
      );

      expect(response.status).toBe(403);
      expect(await countTaskImages()).toBe(before);
      expect(await findStoredImage(created.body.data.id)).toBeNull();
    });

    it('não deve armazenar imagem quando os dados enviados são inválidos', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createTask(admin.token, familyId);
      const before = await countTaskImages();

      const response = await patchTaskWithImage(
        admin.token,
        familyId,
        created.body.data.id,
      ).field('points', '0');

      expect(response.status).toBe(400);
      expect(await countTaskImages()).toBe(before);
    });

    it('deve manter a imagem antiga funcionando e descartar a nova se o update falhar', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createTaskWithImage(admin.token, familyId);
      const image = await findStoredImage(created.body.data.id);
      const filesBefore = await prisma.file.count();
      const imagesBefore = await countTaskImages();

      jest
        .spyOn(prisma.task, 'update')
        .mockRejectedValueOnce(new Error('Falha simulada no update'));

      const response = await patchTaskWithImage(
        admin.token,
        familyId,
        created.body.data.id,
      );

      expect(response.status).toBe(500);
      expect(await prisma.file.count()).toBe(filesBefore);
      expect(await countTaskImages()).toBe(imagesBefore);
      expect((await findStoredImage(created.body.data.id))!.storageKey).toBe(
        image!.storageKey,
      );
      expect(await checkS3ObjectExists(image!.storageKey)).toBe(true);

      const current = await getTask(
        admin.token,
        familyId,
        created.body.data.id,
      );

      expect((await fetch(current.body.data.imageUrl)).status).toBe(200);
    });
  });

  describe('Exclusão', () => {
    it('deve excluir a tarefa como administrador', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createTask(admin.token, familyId);

      const response = await deleteTask(
        admin.token,
        familyId,
        created.body.data.id,
      );

      expect(response.status).toBe(200);

      const lookup = await getTask(admin.token, familyId, created.body.data.id);

      expect(lookup.status).toBe(404);
    });

    it('deve permitir que responsável comum exclua a tarefa', async () => {
      const { admin, familyId, inviteCode } = await setupFamily();
      const member = await addMember(inviteCode);
      const created = await createTask(admin.token, familyId);

      const response = await deleteTask(
        member.token,
        familyId,
        created.body.data.id,
      );

      expect(response.status).toBe(200);
      expect(
        await prisma.task.findUnique({ where: { id: created.body.data.id } }),
      ).toBeNull();
    });

    it('deve remover a tarefa dos detalhes da família', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createTask(admin.token, familyId);

      await deleteTask(admin.token, familyId, created.body.data.id);

      const family = await getFamily(admin.token, familyId);

      expect(
        family.body.data.tasks.map((task: { id: string }) => task.id),
      ).not.toContain(created.body.data.id);
    });

    it('deve apagar a imagem do armazenamento ao excluir a tarefa', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createTaskWithImage(admin.token, familyId);
      const image = await findStoredImage(created.body.data.id);

      const response = await deleteTask(
        admin.token,
        familyId,
        created.body.data.id,
      );

      expect(response.status).toBe(200);
      expect(await checkS3ObjectExists(image!.storageKey)).toBe(false);
      expect(
        await prisma.file.findUnique({ where: { id: image!.id } }),
      ).toBeNull();
    });

    it('não deve apagar a imagem da biblioteca ao excluir a tarefa', async () => {
      const { admin, familyId } = await setupFamily();
      const library = await createLibraryImage();
      const created = await createTask(admin.token, familyId, {
        libraryImageId: library.id,
      });

      const response = await deleteTask(
        admin.token,
        familyId,
        created.body.data.id,
      );

      expect(response.status).toBe(200);
      expect(
        await prisma.libraryImage.findUnique({ where: { id: library.id } }),
      ).not.toBeNull();
      expect(
        await prisma.file.findUnique({ where: { id: library.fileId } }),
      ).not.toBeNull();
    });

    it('deve retornar 404 ao excluir a mesma tarefa duas vezes', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createTask(admin.token, familyId);

      await deleteTask(admin.token, familyId, created.body.data.id);

      const response = await deleteTask(
        admin.token,
        familyId,
        created.body.data.id,
      );

      expect(response.status).toBe(404);
    });

    it('deve impedir criança de excluir tarefa', async () => {
      const { admin, familyId } = await setupFamily();
      const child = await addChild(admin.token, familyId);
      const created = await createTask(admin.token, familyId);

      const response = await deleteTask(
        child.token,
        familyId,
        created.body.data.id,
      );

      expect(response.status).toBe(403);
      expect(
        (await getTask(admin.token, familyId, created.body.data.id)).status,
      ).toBe(200);
    });

    it('deve impedir responsável de fora da família de excluir a tarefa', async () => {
      const { admin, familyId } = await setupFamily();
      const outsider = await createAndLoginResponsible(
        app,
        unique('outsider-delete'),
      );
      const created = await createTaskWithImage(admin.token, familyId);
      const image = await findStoredImage(created.body.data.id);

      const response = await deleteTask(
        outsider.token,
        familyId,
        created.body.data.id,
      );

      expect(response.status).toBe(403);
      expect(
        (await getTask(admin.token, familyId, created.body.data.id)).status,
      ).toBe(200);
      expect(await checkS3ObjectExists(image!.storageKey)).toBe(true);
    });

    it('deve retornar 404 ao excluir tarefa inexistente', async () => {
      const { admin, familyId } = await setupFamily();

      const response = await deleteTask(admin.token, familyId, randomUUID());

      expect(response.status).toBe(404);
    });

    it('deve retornar 404 ao excluir tarefa de outra família sem apagá-la', async () => {
      const familyA = await setupFamily('Família A');
      const familyB = await setupFamily('Família B');
      const taskB = await createTaskWithImage(
        familyB.admin.token,
        familyB.familyId,
      );
      const image = await findStoredImage(taskB.body.data.id);

      const response = await deleteTask(
        familyA.admin.token,
        familyA.familyId,
        taskB.body.data.id,
      );

      expect(response.status).toBe(404);
      expect(
        (
          await getTask(
            familyB.admin.token,
            familyB.familyId,
            taskB.body.data.id,
          )
        ).status,
      ).toBe(200);
      expect(await checkS3ObjectExists(image!.storageKey)).toBe(true);
    });

    it('deve rejeitar IDs inválidos na exclusão', async () => {
      const { admin, familyId } = await setupFamily();

      const invalidTask = await deleteTask(admin.token, familyId, 'nao-e-uuid');
      const invalidFamily = await deleteTask(
        admin.token,
        'nao-e-uuid',
        randomUUID(),
      );

      expect(invalidTask.status).toBe(400);
      expect(invalidFamily.status).toBe(400);
    });

    it('deve rejeitar exclusão sem autenticação', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createTask(admin.token, familyId);

      const response = await request(app).delete(
        taskPath(familyId, created.body.data.id),
      );

      expect(response.status).toBe(401);
    });

    it('deve excluir as tarefas junto com a família', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createTask(admin.token, familyId);

      const response = await request(app)
        .delete(`/family/${familyId}`)
        .set('Authorization', bearer(admin.token));

      expect(response.status).toBe(200);
      expect(
        await prisma.task.findUnique({ where: { id: created.body.data.id } }),
      ).toBeNull();
    });

    it('deve remover as imagens das tarefas do armazenamento ao excluir a família', async () => {
      const { admin, familyId } = await setupFamily();
      const first = await createTaskWithImage(admin.token, familyId);
      const second = await createTaskWithImage(
        admin.token,
        familyId,
        VALID_JPEG_BUFFER,
        'image/jpeg',
        'segunda.jpg',
      );
      const firstImage = await findStoredImage(first.body.data.id);
      const secondImage = await findStoredImage(second.body.data.id);

      const response = await request(app)
        .delete(`/family/${familyId}`)
        .set('Authorization', bearer(admin.token));

      expect(response.status).toBe(200);
      expect(await checkS3ObjectExists(firstImage!.storageKey)).toBe(false);
      expect(await checkS3ObjectExists(secondImage!.storageKey)).toBe(false);
    });
  });

  describe('Isolamento entre famílias', () => {
    it('deve impedir que membro de uma família acesse tarefas de outra', async () => {
      const familyA = await setupFamily('Família A');
      const familyB = await setupFamily('Família B');
      const taskB = await createTask(familyB.admin.token, familyB.familyId);

      const get = await getTask(
        familyA.admin.token,
        familyB.familyId,
        taskB.body.data.id,
      );
      const patch = await patchTask(
        familyA.admin.token,
        familyB.familyId,
        taskB.body.data.id,
        { title: 'Invasão' },
      );
      const remove = await deleteTask(
        familyA.admin.token,
        familyB.familyId,
        taskB.body.data.id,
      );

      expect(get.status).toBe(403);
      expect(patch.status).toBe(403);
      expect(remove.status).toBe(403);

      const intact = await getTask(
        familyB.admin.token,
        familyB.familyId,
        taskB.body.data.id,
      );

      expect(intact.status).toBe(200);
      expect(intact.body.data.title).toBe('Arrumar o quarto');
    });

    it('deve retornar 404 ao usar a própria família na URL com a tarefa de outra', async () => {
      const familyA = await setupFamily('Família A');
      const familyB = await setupFamily('Família B');
      const taskB = await createTask(familyB.admin.token, familyB.familyId);

      const get = await getTask(
        familyA.admin.token,
        familyA.familyId,
        taskB.body.data.id,
      );
      const patch = await patchTask(
        familyA.admin.token,
        familyA.familyId,
        taskB.body.data.id,
        { title: 'Invasão' },
      );
      const remove = await deleteTask(
        familyA.admin.token,
        familyA.familyId,
        taskB.body.data.id,
      );

      expect(get.status).toBe(404);
      expect(patch.status).toBe(404);
      expect(remove.status).toBe(404);

      const intact = await getTask(
        familyB.admin.token,
        familyB.familyId,
        taskB.body.data.id,
      );

      expect(intact.status).toBe(200);
    });

    it('deve impedir que criança de uma família acesse tarefas de outra', async () => {
      const familyA = await setupFamily('Família A');
      const familyB = await setupFamily('Família B');
      const childA = await addChild(familyA.admin.token, familyA.familyId);
      const taskB = await createTask(familyB.admin.token, familyB.familyId);

      const response = await getTask(
        childA.token,
        familyB.familyId,
        taskB.body.data.id,
      );

      expect(response.status).toBe(404);
    });

    it('deve listar nos detalhes da família apenas as tarefas dela', async () => {
      const familyA = await setupFamily('Família A');
      const familyB = await setupFamily('Família B');
      const taskA = await createTask(familyA.admin.token, familyA.familyId);
      const taskB = await createTask(familyB.admin.token, familyB.familyId);

      const response = await getFamily(familyA.admin.token, familyA.familyId);

      const ids = response.body.data.tasks.map(
        (task: { id: string }) => task.id,
      );

      expect(ids).toContain(taskA.body.data.id);
      expect(ids).not.toContain(taskB.body.data.id);
    });

    it('deve permitir que quem participa de duas famílias acesse tarefas de ambas', async () => {
      const familyA = await setupFamily('Família A');
      const familyB = await setupFamily('Família B');

      await request(app)
        .post('/family/join')
        .set('Authorization', bearer(familyA.admin.token))
        .send({ inviteCode: familyB.inviteCode });

      const taskB = await createTask(familyB.admin.token, familyB.familyId);

      const response = await getTask(
        familyA.admin.token,
        familyB.familyId,
        taskB.body.data.id,
      );

      expect(response.status).toBe(200);
    });
  });

  describe('Perda de acesso', () => {
    it('deve revogar o acesso do responsável removido da família', async () => {
      const { admin, familyId, inviteCode } = await setupFamily();
      const member = await addMember(inviteCode);
      const created = await createTask(admin.token, familyId);

      const removal = await request(app)
        .delete(`/family/${familyId}/responsibles/${member.user.id}`)
        .set('Authorization', bearer(admin.token));

      expect(removal.status).toBe(200);

      const get = await getTask(member.token, familyId, created.body.data.id);
      const patch = await patchTask(
        member.token,
        familyId,
        created.body.data.id,
        { title: 'Sem acesso' },
      );
      const remove = await deleteTask(
        member.token,
        familyId,
        created.body.data.id,
      );
      const create = await createTask(member.token, familyId);

      expect(get.status).toBe(403);
      expect(patch.status).toBe(403);
      expect(remove.status).toBe(403);
      expect(create.status).toBe(403);
    });

    it('deve revogar o acesso do responsável que saiu da família', async () => {
      const { admin, familyId, inviteCode } = await setupFamily();
      const member = await addMember(inviteCode);
      const created = await createTask(admin.token, familyId);

      const leave = await request(app)
        .delete(`/family/${familyId}/membership`)
        .set('Authorization', bearer(member.token));

      expect(leave.status).toBe(200);

      const response = await getTask(
        member.token,
        familyId,
        created.body.data.id,
      );

      expect(response.status).toBe(403);
    });

    it('deve revogar o acesso da criança removida da família', async () => {
      const { admin, familyId } = await setupFamily();
      const child = await addChild(admin.token, familyId);
      const created = await createTask(admin.token, familyId);

      const before = await getTask(child.token, familyId, created.body.data.id);

      expect(before.status).toBe(200);

      const removal = await request(app)
        .delete(`/family/${familyId}/children/${child.childUser.id}`)
        .set('Authorization', bearer(admin.token));

      expect(removal.status).toBe(200);

      const after = await getTask(child.token, familyId, created.body.data.id);

      expect(after.status).toBe(404);
    });

    it('deve conceder acesso ao responsável que entra na família depois da criação da tarefa', async () => {
      const { admin, familyId, inviteCode } = await setupFamily();
      const created = await createTask(admin.token, familyId);
      const lateMember = await addMember(inviteCode);

      const response = await getTask(
        lateMember.token,
        familyId,
        created.body.data.id,
      );

      expect(response.status).toBe(200);
    });

    it('deve manter as tarefas acessíveis quando o responsável que as criou exclui a conta', async () => {
      const { admin, familyId, inviteCode } = await setupFamily();
      const member = await addMember(inviteCode);
      const created = await createTaskWithImage(member.token, familyId);
      const image = await findStoredImage(created.body.data.id);

      const deletion = await request(app)
        .delete('/responsible/me')
        .set('Authorization', bearer(member.token));

      expect(deletion.status).toBe(200);

      const response = await getTask(
        admin.token,
        familyId,
        created.body.data.id,
      );

      expect(response.status).toBe(200);
      expect(response.body.data.id).toBe(created.body.data.id);
      expect(await checkS3ObjectExists(image!.storageKey)).toBe(true);
    });
  });
});
