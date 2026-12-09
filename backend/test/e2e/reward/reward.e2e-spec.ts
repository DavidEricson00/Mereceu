import { randomUUID } from 'node:crypto';

import { jest } from '@jest/globals';
import request from 'supertest';

import app from '../../../src/app.js';
import prisma from '../../../src/config/prisma.js';
import {
  COST_POINTS_MAX,
  DESCRIPTION_MAX,
  NAME_MAX,
  REWARD_TYPES,
} from '../../../src/constants/reward.js';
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

  return `reward-${label}-${sequence}`;
}

function bearer(token: string) {
  return `Bearer ${token}`;
}

async function setupFamily(name = 'Família Recompensas') {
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

function createReward(
  token: string,
  familyId: string,
  overrides: Record<string, unknown> = {},
) {
  return request(app)
    .post(`/family/${familyId}/rewards`)
    .set('Authorization', bearer(token))
    .send({
      name: 'Sorvete no fim de semana',
      type: 'ITEM',
      costPoints: 50,
      ...overrides,
    });
}

function createRewardWithImage(
  token: string,
  familyId: string,
  buffer: Buffer = VALID_PNG_BUFFER,
  contentType = 'image/png',
  filename = 'recompensa.png',
) {
  return request(app)
    .post(`/family/${familyId}/rewards`)
    .set('Authorization', bearer(token))
    .field('name', 'Recompensa com imagem')
    .field('type', 'PASSEIO')
    .field('costPoints', '80')
    .attach('image', buffer, { filename, contentType });
}

function getReward(token: string, familyId: string, rewardId: string) {
  return request(app)
    .get(`/family/${familyId}/rewards/${rewardId}`)
    .set('Authorization', bearer(token));
}

function patchReward(
  token: string,
  familyId: string,
  rewardId: string,
  body: Record<string, unknown>,
) {
  return request(app)
    .patch(`/family/${familyId}/rewards/${rewardId}`)
    .set('Authorization', bearer(token))
    .send(body);
}

function patchRewardWithImage(
  token: string,
  familyId: string,
  rewardId: string,
  buffer: Buffer = VALID_JPEG_BUFFER,
  contentType = 'image/jpeg',
  filename = 'nova.jpg',
) {
  return request(app)
    .patch(`/family/${familyId}/rewards/${rewardId}`)
    .set('Authorization', bearer(token))
    .attach('image', buffer, { filename, contentType });
}

function patchRewardMultipart(
  token: string,
  familyId: string,
  rewardId: string,
) {
  return request(app)
    .patch(`/family/${familyId}/rewards/${rewardId}`)
    .set('Authorization', bearer(token));
}

function deleteReward(token: string, familyId: string, rewardId: string) {
  return request(app)
    .delete(`/family/${familyId}/rewards/${rewardId}`)
    .set('Authorization', bearer(token));
}

function getFamily(token: string, familyId: string) {
  return request(app)
    .get(`/family/${familyId}`)
    .set('Authorization', bearer(token));
}

async function findStoredImage(rewardId: string) {
  const reward = await prisma.reward.findUnique({
    where: { id: rewardId },
    select: { image: { select: { id: true, storageKey: true } } },
  });

  return reward?.image ?? null;
}

async function countRewardImages() {
  return (await listS3Objects('rewards/images')).length;
}

async function countRewards(familyId: string) {
  return prisma.reward.count({ where: { familyId } });
}

async function setRedeemedQuantity(rewardId: string, redeemedQuantity: number) {
  await prisma.reward.update({
    where: { id: rewardId },
    data: { redeemedQuantity },
  });
}

describe('Reward', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Criação', () => {
    it('deve criar uma recompensa mínima como administrador', async () => {
      const { admin, familyId } = await setupFamily();

      const response = await createReward(admin.token, familyId);

      expect(response.status).toBe(201);
      expect(response.body.data.id).toBeDefined();
      expect(response.body.data).toMatchObject({
        familyId,
        name: 'Sorvete no fim de semana',
        type: 'ITEM',
        costPoints: 50,
      });
    });

    it('deve criar uma recompensa como responsável comum', async () => {
      const { familyId, inviteCode } = await setupFamily();
      const member = await addMember(inviteCode);

      const response = await createReward(member.token, familyId);

      expect(response.status).toBe(201);
      expect(response.body.data.familyId).toBe(familyId);
    });

    it('deve aplicar os valores padrão', async () => {
      const { admin, familyId } = await setupFamily();

      const response = await createReward(admin.token, familyId);

      expect(response.status).toBe(201);
      expect(response.body.data).toMatchObject({
        description: null,
        active: true,
        redeemedQuantity: 0,
        redemptionLimit: null,
        imageUrl: null,
      });
    });

    it('deve criar com todos os campos', async () => {
      const { admin, familyId } = await setupFamily();

      const response = await createReward(admin.token, familyId, {
        name: 'Noite do pijama',
        description: 'Dormir na casa de um amigo.',
        type: 'PASSEIO',
        costPoints: 300,
        redemptionLimit: 3,
        active: false,
      });

      expect(response.status).toBe(201);
      expect(response.body.data).toMatchObject({
        name: 'Noite do pijama',
        description: 'Dormir na casa de um amigo.',
        type: 'PASSEIO',
        costPoints: 300,
        redemptionLimit: 3,
        active: false,
        redeemedQuantity: 0,
      });
    });

    it.each(Object.values(REWARD_TYPES))(
      'deve aceitar o tipo %s',
      async (type) => {
        const { admin, familyId } = await setupFamily();

        const response = await createReward(admin.token, familyId, { type });

        expect(response.status).toBe(201);
        expect(response.body.data.type).toBe(type);
      },
    );

    it('deve aceitar os valores limite', async () => {
      const { admin, familyId } = await setupFamily();

      const response = await createReward(admin.token, familyId, {
        name: 'a'.repeat(NAME_MAX),
        description: 'b'.repeat(DESCRIPTION_MAX),
        costPoints: COST_POINTS_MAX,
        redemptionLimit: 1,
      });

      expect(response.status).toBe(201);
      expect(response.body.data.name).toHaveLength(NAME_MAX);
      expect(response.body.data.description).toHaveLength(DESCRIPTION_MAX);
      expect(response.body.data.costPoints).toBe(COST_POINTS_MAX);
    });

    it('deve remover espaços extras do nome', async () => {
      const { admin, familyId } = await setupFamily();

      const response = await createReward(admin.token, familyId, {
        name: '   Cinema   ',
      });

      expect(response.status).toBe(201);
      expect(response.body.data.name).toBe('Cinema');
    });

    it('deve aceitar redemptionLimit positivo e ausente', async () => {
      const { admin, familyId } = await setupFamily();

      const withLimit = await createReward(admin.token, familyId, {
        redemptionLimit: 5,
      });
      const withoutLimit = await createReward(admin.token, familyId);
      const withNull = await createReward(admin.token, familyId, {
        redemptionLimit: null,
      });

      expect(withLimit.status).toBe(201);
      expect(withLimit.body.data.redemptionLimit).toBe(5);
      expect(withoutLimit.body.data.redemptionLimit).toBeNull();
      expect(withNull.status).toBe(201);
      expect(withNull.body.data.redemptionLimit).toBeNull();
    });

    it('deve ignorar redeemedQuantity enviado no corpo', async () => {
      const { admin, familyId } = await setupFamily();

      const response = await createReward(admin.token, familyId, {
        redeemedQuantity: 99,
      });

      expect(response.status).toBe(201);
      expect(response.body.data.redeemedQuantity).toBe(0);
    });

    it('não deve expor createdById nem dados internos de armazenamento', async () => {
      const { admin, familyId } = await setupFamily();

      const response = await createRewardWithImage(admin.token, familyId);
      const serialized = JSON.stringify(response.body);

      expect(response.status).toBe(201);
      expect(response.body.data).not.toHaveProperty('createdById');
      expect(response.body.data).not.toHaveProperty('image');
      expect(response.body.data).not.toHaveProperty('imageFileId');
      expect(serialized).not.toContain('storageKey');
    });

    it('deve aceitar multipart com active=false', async () => {
      const { admin, familyId } = await setupFamily();

      const response = await createRewardWithImage(admin.token, familyId).field(
        'active',
        'false',
      );

      expect(response.status).toBe(201);
      expect(response.body.data.active).toBe(false);
    });

    it('deve aceitar multipart com active=true', async () => {
      const { admin, familyId } = await setupFamily();

      const response = await createRewardWithImage(admin.token, familyId).field(
        'active',
        'true',
      );

      expect(response.status).toBe(201);
      expect(response.body.data.active).toBe(true);
    });

    it('deve converter redemptionLimit do multipart e tratar string vazia como null', async () => {
      const { admin, familyId } = await setupFamily();

      const withLimit = await createRewardWithImage(
        admin.token,
        familyId,
      ).field('redemptionLimit', '4');
      const emptyLimit = await createRewardWithImage(
        admin.token,
        familyId,
      ).field('redemptionLimit', '');

      expect(withLimit.status).toBe(201);
      expect(withLimit.body.data.redemptionLimit).toBe(4);
      expect(emptyLimit.status).toBe(201);
      expect(emptyLimit.body.data.redemptionLimit).toBeNull();
    });

    it('deve exibir a recompensa criada nos detalhes da família', async () => {
      const { admin, familyId } = await setupFamily();

      const created = await createReward(admin.token, familyId);
      const family = await getFamily(admin.token, familyId);

      expect(family.status).toBe(200);
      expect(
        family.body.data.rewards.map((reward: { id: string }) => reward.id),
      ).toContain(created.body.data.id);
    });

    it('deve impedir criança de criar recompensa', async () => {
      const { admin, familyId } = await setupFamily();
      const child = await addChild(admin.token, familyId);

      const response = await createReward(child.token, familyId);

      expect(response.status).toBe(403);
      expect(await countRewards(familyId)).toBe(0);
    });

    it('deve rejeitar criação sem autenticação', async () => {
      const { familyId } = await setupFamily();

      const response = await request(app)
        .post(`/family/${familyId}/rewards`)
        .send({ name: 'Sem token', type: 'ITEM', costPoints: 10 });

      expect(response.status).toBe(401);
    });

    it('deve impedir responsável de fora da família de criar recompensa', async () => {
      const { familyId } = await setupFamily();
      const outsider = await createAndLoginResponsible(app, unique('outsider'));

      const response = await createReward(outsider.token, familyId);

      expect(response.status).toBe(403);
    });

    it('deve impedir criação em família inexistente', async () => {
      const responsible = await createAndLoginResponsible(
        app,
        unique('no-family'),
      );

      const response = await createReward(responsible.token, randomUUID());

      expect(response.status).toBe(403);
    });

    it('deve impedir criação em outra família da qual o responsável não participa', async () => {
      const familyA = await setupFamily('Família A');
      const familyB = await setupFamily('Família B');

      const response = await createReward(
        familyA.admin.token,
        familyB.familyId,
      );

      expect(response.status).toBe(403);
      expect(await countRewards(familyB.familyId)).toBe(0);
    });

    it('deve rejeitar familyId inválido', async () => {
      const { admin } = await setupFamily();

      const response = await createReward(admin.token, 'nao-e-uuid');

      expect(response.status).toBe(400);
    });

    it.each([
      ['nome ausente', { name: undefined }],
      ['nome vazio', { name: '' }],
      ['nome só com espaços', { name: '   ' }],
      ['nome com 1 caractere', { name: 'a' }],
      ['nome acima do máximo', { name: 'a'.repeat(NAME_MAX + 1) }],
      [
        'descrição acima do máximo',
        { description: 'a'.repeat(DESCRIPTION_MAX + 1) },
      ],
      ['tipo ausente', { type: undefined }],
      ['tipo inválido', { type: 'INEXISTENTE' }],
      ['custo ausente', { costPoints: undefined }],
      ['custo zero', { costPoints: 0 }],
      ['custo negativo', { costPoints: -5 }],
      ['custo decimal', { costPoints: 1.5 }],
      ['custo não numérico', { costPoints: 'abc' }],
      ['custo acima do máximo', { costPoints: COST_POINTS_MAX + 1 }],
      ['limite zero', { redemptionLimit: 0 }],
      ['limite negativo', { redemptionLimit: -1 }],
      ['limite decimal', { redemptionLimit: 1.5 }],
      ['limite não numérico', { redemptionLimit: 'abc' }],
      ['active inválido', { active: 'talvez' }],
    ])('deve rejeitar criação com %s', async (_label, overrides) => {
      const { admin, familyId } = await setupFamily();

      const response = await createReward(admin.token, familyId, overrides);

      expect(response.status).toBe(400);
      expect(await countRewards(familyId)).toBe(0);
    });
  });

  describe('Imagem na criação', () => {
    it.each([
      ['PNG', VALID_PNG_BUFFER, 'image/png', 'png'],
      ['JPEG', VALID_JPEG_BUFFER, 'image/jpeg', 'jpg'],
      ['WebP', VALID_WEBP_BUFFER, 'image/webp', 'webp'],
    ])(
      'deve criar recompensa com imagem %s e retornar URL assinada',
      async (_label, buffer, contentType, extension) => {
        const { admin, familyId } = await setupFamily();

        const response = await createRewardWithImage(
          admin.token,
          familyId,
          buffer,
          contentType,
          `recompensa.${extension}`,
        );

        expect(response.status).toBe(201);
        expect(typeof response.body.data.imageUrl).toBe('string');

        const { expiresIn, hasSignature } = parsePresignedUrl(
          response.body.data.imageUrl,
        );

        expect(expiresIn).toBe(3600);
        expect(hasSignature).toBe(true);

        const stored = await findStoredImage(response.body.data.id);

        expect(stored).not.toBeNull();
        expect(stored!.storageKey.startsWith('rewards/')).toBe(true);
        expect(stored!.storageKey.endsWith(`.${extension}`)).toBe(true);
        expect(await checkS3ObjectExists(stored!.storageKey)).toBe(true);

        const download = await fetch(response.body.data.imageUrl);

        expect(download.status).toBe(200);
        expect(Buffer.from(await download.arrayBuffer()).equals(buffer)).toBe(
          true,
        );
      },
    );

    it('deve rejeitar arquivo com formato inválido sem criar a recompensa', async () => {
      const { admin, familyId } = await setupFamily();
      const before = await countRewardImages();

      const response = await createRewardWithImage(
        admin.token,
        familyId,
        INVALID_FORMAT_BUFFER,
        'text/plain',
        'recompensa.txt',
      );

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('INVALID_INPUT');
      expect(await countRewardImages()).toBe(before);
      expect(await countRewards(familyId)).toBe(0);
    });

    it('deve rejeitar imagem acima de 5 MB sem criar a recompensa', async () => {
      const { admin, familyId } = await setupFamily();
      const before = await countRewardImages();

      const response = await createRewardWithImage(
        admin.token,
        familyId,
        OVERSIZED_IMAGE_BUFFER,
      );

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('INVALID_INPUT');
      expect(await countRewardImages()).toBe(before);
      expect(await countRewards(familyId)).toBe(0);
    });

    it('não deve armazenar imagem quando o responsável não pertence à família', async () => {
      const { familyId } = await setupFamily();
      const outsider = await createAndLoginResponsible(
        app,
        unique('outsider-img'),
      );
      const before = await countRewardImages();

      const response = await createRewardWithImage(outsider.token, familyId);

      expect(response.status).toBe(403);
      expect(await countRewardImages()).toBe(before);
    });

    it('não deve armazenar imagem quando os dados são inválidos', async () => {
      const { admin, familyId } = await setupFamily();
      const before = await countRewardImages();

      const response = await createRewardWithImage(admin.token, familyId).field(
        'costPoints',
        '0',
      );

      expect(response.status).toBe(400);
      expect(await countRewardImages()).toBe(before);
      expect(await countRewards(familyId)).toBe(0);
    });
  });

  describe('Consulta por ID', () => {
    it('deve permitir que o administrador consulte a recompensa', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createReward(admin.token, familyId);

      const response = await getReward(
        admin.token,
        familyId,
        created.body.data.id,
      );

      expect(response.status).toBe(200);
      expect(response.body.data).toMatchObject({
        id: created.body.data.id,
        familyId,
        name: 'Sorvete no fim de semana',
        costPoints: 50,
      });
    });

    it('deve permitir que um responsável comum consulte a recompensa', async () => {
      const { admin, familyId, inviteCode } = await setupFamily();
      const member = await addMember(inviteCode);
      const created = await createReward(admin.token, familyId);

      const response = await getReward(
        member.token,
        familyId,
        created.body.data.id,
      );

      expect(response.status).toBe(200);
      expect(response.body.data.id).toBe(created.body.data.id);
    });

    it('deve permitir que uma criança da família consulte recompensa ativa', async () => {
      const { admin, familyId } = await setupFamily();
      const child = await addChild(admin.token, familyId);
      const created = await createReward(admin.token, familyId);

      const response = await getReward(
        child.token,
        familyId,
        created.body.data.id,
      );

      expect(response.status).toBe(200);
      expect(response.body.data.id).toBe(created.body.data.id);
    });

    it('deve permitir que o responsável consulte recompensa inativa', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createReward(admin.token, familyId, {
        active: false,
      });

      const response = await getReward(
        admin.token,
        familyId,
        created.body.data.id,
      );

      expect(response.status).toBe(200);
      expect(response.body.data.active).toBe(false);
    });

    it('deve retornar 404 para criança consultando recompensa inativa', async () => {
      const { admin, familyId } = await setupFamily();
      const child = await addChild(admin.token, familyId);
      const created = await createReward(admin.token, familyId, {
        active: false,
      });

      const response = await getReward(
        child.token,
        familyId,
        created.body.data.id,
      );

      expect(response.status).toBe(404);
    });

    it('deve retornar imageUrl nula sem imagem', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createReward(admin.token, familyId);

      const response = await getReward(
        admin.token,
        familyId,
        created.body.data.id,
      );

      expect(response.body.data.imageUrl).toBeNull();
    });

    it('deve retornar imageUrl válida com imagem, inclusive para a criança', async () => {
      const { admin, familyId } = await setupFamily();
      const child = await addChild(admin.token, familyId);
      const created = await createRewardWithImage(admin.token, familyId);

      const forResponsible = await getReward(
        admin.token,
        familyId,
        created.body.data.id,
      );
      const forChild = await getReward(
        child.token,
        familyId,
        created.body.data.id,
      );

      for (const response of [forResponsible, forChild]) {
        expect(response.status).toBe(200);
        expect(typeof response.body.data.imageUrl).toBe('string');
        expect(
          parsePresignedUrl(response.body.data.imageUrl).hasSignature,
        ).toBe(true);
      }

      const download = await fetch(forChild.body.data.imageUrl);

      expect(download.status).toBe(200);
    });

    it('não deve expor createdById nem dados internos de armazenamento', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createRewardWithImage(admin.token, familyId);

      const response = await getReward(
        admin.token,
        familyId,
        created.body.data.id,
      );

      expect(response.body.data).not.toHaveProperty('createdById');
      expect(response.body.data).not.toHaveProperty('image');
      expect(response.body.data).not.toHaveProperty('imageFileId');
      expect(JSON.stringify(response.body)).not.toContain('storageKey');
    });

    it('deve rejeitar IDs inválidos', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createReward(admin.token, familyId);

      const invalidReward = await getReward(
        admin.token,
        familyId,
        'nao-e-uuid',
      );
      const invalidFamily = await getReward(
        admin.token,
        'nao-e-uuid',
        created.body.data.id,
      );

      expect(invalidReward.status).toBe(400);
      expect(invalidFamily.status).toBe(400);
    });

    it('deve rejeitar consulta sem autenticação', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createReward(admin.token, familyId);

      const response = await request(app).get(
        `/family/${familyId}/rewards/${created.body.data.id}`,
      );

      expect(response.status).toBe(401);
    });

    it('deve impedir responsável de fora da família de consultar a recompensa', async () => {
      const { admin, familyId } = await setupFamily();
      const outsider = await createAndLoginResponsible(
        app,
        unique('outsider-get'),
      );
      const created = await createReward(admin.token, familyId);

      const response = await getReward(
        outsider.token,
        familyId,
        created.body.data.id,
      );

      expect(response.status).toBe(403);
    });

    it('deve retornar 404 para criança de fora da família', async () => {
      const { admin, familyId } = await setupFamily();
      const outsiderChild = await createAndLoginChild(app, unique('c-out'));
      const created = await createReward(admin.token, familyId);

      const response = await getReward(
        outsiderChild.token,
        familyId,
        created.body.data.id,
      );

      expect(response.status).toBe(404);
    });

    it('deve retornar 404 para recompensa inexistente', async () => {
      const { admin, familyId } = await setupFamily();

      const response = await getReward(admin.token, familyId, randomUUID());

      expect(response.status).toBe(404);
    });

    it('deve retornar 404 para recompensa de outra família', async () => {
      const familyA = await setupFamily('Família A');
      const familyB = await setupFamily('Família B');
      const rewardB = await createReward(familyB.admin.token, familyB.familyId);

      const response = await getReward(
        familyA.admin.token,
        familyA.familyId,
        rewardB.body.data.id,
      );

      expect(response.status).toBe(404);
    });

    it('deve retornar 403 ao usar o ID da família alheia na URL', async () => {
      const familyA = await setupFamily('Família A');
      const familyB = await setupFamily('Família B');
      const rewardB = await createReward(familyB.admin.token, familyB.familyId);

      const response = await getReward(
        familyA.admin.token,
        familyB.familyId,
        rewardB.body.data.id,
      );

      expect(response.status).toBe(403);
    });
  });

  describe('Atualização', () => {
    it('deve atualizar todos os campos individualmente', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createReward(admin.token, familyId);
      const id = created.body.data.id as string;

      const name = await patchReward(admin.token, familyId, id, {
        name: 'Novo nome',
      });
      const description = await patchReward(admin.token, familyId, id, {
        description: 'Nova descrição',
      });
      const type = await patchReward(admin.token, familyId, id, {
        type: 'TEMPO_TELA',
      });
      const costPoints = await patchReward(admin.token, familyId, id, {
        costPoints: 120,
      });
      const redemptionLimit = await patchReward(admin.token, familyId, id, {
        redemptionLimit: 7,
      });
      const active = await patchReward(admin.token, familyId, id, {
        active: false,
      });

      expect(name.body.data.name).toBe('Novo nome');
      expect(description.body.data.description).toBe('Nova descrição');
      expect(type.body.data.type).toBe('TEMPO_TELA');
      expect(costPoints.body.data.costPoints).toBe(120);
      expect(redemptionLimit.body.data.redemptionLimit).toBe(7);
      expect(active.body.data.active).toBe(false);

      for (const response of [
        name,
        description,
        type,
        costPoints,
        redemptionLimit,
        active,
      ]) {
        expect(response.status).toBe(200);
      }

      const final = await getReward(admin.token, familyId, id);

      expect(final.body.data).toMatchObject({
        name: 'Novo nome',
        description: 'Nova descrição',
        type: 'TEMPO_TELA',
        costPoints: 120,
        redemptionLimit: 7,
        active: false,
      });
    });

    it('deve atualizar apenas os campos enviados', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createReward(admin.token, familyId, {
        description: 'Descrição original',
        redemptionLimit: 3,
      });

      const response = await patchReward(
        admin.token,
        familyId,
        created.body.data.id,
        { costPoints: 99 },
      );

      expect(response.status).toBe(200);
      expect(response.body.data).toMatchObject({
        name: 'Sorvete no fim de semana',
        description: 'Descrição original',
        type: 'ITEM',
        redemptionLimit: 3,
        costPoints: 99,
      });
    });

    it('não deve reativar a recompensa quando active não é enviado', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createReward(admin.token, familyId, {
        active: false,
      });

      const response = await patchReward(
        admin.token,
        familyId,
        created.body.data.id,
        { name: 'Outro nome' },
      );

      expect(response.status).toBe(200);
      expect(response.body.data.active).toBe(false);
    });

    it('deve limpar description e redemptionLimit com null no JSON', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createReward(admin.token, familyId, {
        description: 'Será removida',
        redemptionLimit: 4,
      });

      const response = await patchReward(
        admin.token,
        familyId,
        created.body.data.id,
        { description: null, redemptionLimit: null },
      );

      expect(response.status).toBe(200);
      expect(response.body.data.description).toBeNull();
      expect(response.body.data.redemptionLimit).toBeNull();
    });

    it('deve limpar description e redemptionLimit com string vazia no multipart', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createReward(admin.token, familyId, {
        description: 'Será removida',
        redemptionLimit: 4,
      });

      const response = await patchRewardMultipart(
        admin.token,
        familyId,
        created.body.data.id,
      )
        .field('description', '')
        .field('redemptionLimit', '');

      expect(response.status).toBe(200);
      expect(response.body.data.description).toBeNull();
      expect(response.body.data.redemptionLimit).toBeNull();
    });

    it('deve aceitar campos numéricos e booleanos no multipart', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createReward(admin.token, familyId);

      const response = await patchRewardMultipart(
        admin.token,
        familyId,
        created.body.data.id,
      )
        .field('costPoints', '75')
        .field('redemptionLimit', '9')
        .field('active', 'false');

      expect(response.status).toBe(200);
      expect(response.body.data.costPoints).toBe(75);
      expect(response.body.data.redemptionLimit).toBe(9);
      expect(response.body.data.active).toBe(false);
    });

    it('deve ignorar redeemedQuantity enviado no corpo', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createReward(admin.token, familyId);

      const response = await patchReward(
        admin.token,
        familyId,
        created.body.data.id,
        { name: 'Com tentativa', redeemedQuantity: 50 },
      );

      expect(response.status).toBe(200);
      expect(response.body.data.redeemedQuantity).toBe(0);
    });

    it('deve permitir que responsável comum edite recompensa de outro responsável', async () => {
      const { admin, familyId, inviteCode } = await setupFamily();
      const member = await addMember(inviteCode);
      const created = await createReward(admin.token, familyId);

      const response = await patchReward(
        member.token,
        familyId,
        created.body.data.id,
        { name: 'Editada pelo membro' },
      );

      expect(response.status).toBe(200);
      expect(response.body.data.name).toBe('Editada pelo membro');
    });

    it('deve esconder a recompensa da criança ao desativar e mostrar ao reativar', async () => {
      const { admin, familyId } = await setupFamily();
      const child = await addChild(admin.token, familyId);
      const created = await createReward(admin.token, familyId);
      const id = created.body.data.id as string;

      expect((await getReward(child.token, familyId, id)).status).toBe(200);

      await patchReward(admin.token, familyId, id, { active: false });

      expect((await getReward(child.token, familyId, id)).status).toBe(404);
      expect((await getReward(admin.token, familyId, id)).status).toBe(200);

      await patchReward(admin.token, familyId, id, { active: true });

      expect((await getReward(child.token, familyId, id)).status).toBe(200);
    });

    it('deve rejeitar atualização sem nenhum campo', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createReward(admin.token, familyId);

      const response = await patchReward(
        admin.token,
        familyId,
        created.body.data.id,
        {},
      );

      expect(response.status).toBe(400);
    });

    it.each([
      ['nome vazio', { name: '' }],
      ['nome com 1 caractere', { name: 'a' }],
      ['nome acima do máximo', { name: 'a'.repeat(NAME_MAX + 1) }],
      [
        'descrição acima do máximo',
        { description: 'a'.repeat(DESCRIPTION_MAX + 1) },
      ],
      ['tipo inválido', { type: 'INEXISTENTE' }],
      ['custo zero', { costPoints: 0 }],
      ['custo decimal', { costPoints: 2.5 }],
      ['custo acima do máximo', { costPoints: COST_POINTS_MAX + 1 }],
      ['limite zero', { redemptionLimit: 0 }],
      ['limite negativo', { redemptionLimit: -3 }],
      ['active inválido', { active: 'talvez' }],
      ['removeImage inválido', { removeImage: 'talvez' }],
    ])('deve rejeitar atualização com %s', async (_label, body) => {
      const { admin, familyId } = await setupFamily();
      const created = await createReward(admin.token, familyId);

      const response = await patchReward(
        admin.token,
        familyId,
        created.body.data.id,
        body,
      );

      expect(response.status).toBe(400);
    });

    it('não deve alterar a recompensa quando a validação falha', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createReward(admin.token, familyId);

      await patchReward(admin.token, familyId, created.body.data.id, {
        name: 'Não deve salvar',
        costPoints: 0,
      });

      const response = await getReward(
        admin.token,
        familyId,
        created.body.data.id,
      );

      expect(response.body.data.name).toBe('Sorvete no fim de semana');
      expect(response.body.data.costPoints).toBe(50);
    });

    it('deve retornar 409 quando redemptionLimit é menor que redeemedQuantity', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createReward(admin.token, familyId, {
        redemptionLimit: 10,
      });
      const id = created.body.data.id as string;

      await setRedeemedQuantity(id, 5);

      const response = await patchReward(admin.token, familyId, id, {
        redemptionLimit: 4,
      });

      expect(response.status).toBe(409);

      const unchanged = await getReward(admin.token, familyId, id);

      expect(unchanged.body.data.redemptionLimit).toBe(10);
    });

    it('deve permitir redemptionLimit igual a redeemedQuantity', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createReward(admin.token, familyId, {
        redemptionLimit: 10,
      });
      const id = created.body.data.id as string;

      await setRedeemedQuantity(id, 5);

      const response = await patchReward(admin.token, familyId, id, {
        redemptionLimit: 5,
      });

      expect(response.status).toBe(200);
      expect(response.body.data.redemptionLimit).toBe(5);
    });

    it('deve permitir aumentar ou remover o limite com resgates existentes', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createReward(admin.token, familyId, {
        redemptionLimit: 5,
      });
      const id = created.body.data.id as string;

      await setRedeemedQuantity(id, 5);

      const increased = await patchReward(admin.token, familyId, id, {
        redemptionLimit: 20,
      });
      const removed = await patchReward(admin.token, familyId, id, {
        redemptionLimit: null,
      });

      expect(increased.status).toBe(200);
      expect(increased.body.data.redemptionLimit).toBe(20);
      expect(removed.status).toBe(200);
      expect(removed.body.data.redemptionLimit).toBeNull();
      expect(removed.body.data.redeemedQuantity).toBe(5);
    });

    it('deve rejeitar atualização sem autenticação', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createReward(admin.token, familyId);

      const response = await request(app)
        .patch(`/family/${familyId}/rewards/${created.body.data.id}`)
        .send({ name: 'Sem token' });

      expect(response.status).toBe(401);
    });

    it('deve impedir criança de atualizar recompensa', async () => {
      const { admin, familyId } = await setupFamily();
      const child = await addChild(admin.token, familyId);
      const created = await createReward(admin.token, familyId);

      const response = await patchReward(
        child.token,
        familyId,
        created.body.data.id,
        { name: 'Alterada pela criança' },
      );

      expect(response.status).toBe(403);

      const unchanged = await getReward(
        admin.token,
        familyId,
        created.body.data.id,
      );

      expect(unchanged.body.data.name).toBe('Sorvete no fim de semana');
    });

    it('deve impedir responsável de fora da família de atualizar', async () => {
      const { admin, familyId } = await setupFamily();
      const outsider = await createAndLoginResponsible(
        app,
        unique('outsider-patch'),
      );
      const created = await createReward(admin.token, familyId);

      const response = await patchReward(
        outsider.token,
        familyId,
        created.body.data.id,
        { name: 'Invasão' },
      );

      expect(response.status).toBe(403);

      const unchanged = await getReward(
        admin.token,
        familyId,
        created.body.data.id,
      );

      expect(unchanged.body.data.name).toBe('Sorvete no fim de semana');
    });

    it('deve retornar 404 ao atualizar recompensa inexistente', async () => {
      const { admin, familyId } = await setupFamily();

      const response = await patchReward(admin.token, familyId, randomUUID(), {
        name: 'Inexistente',
      });

      expect(response.status).toBe(404);
    });

    it('deve retornar 404 ao atualizar recompensa de outra família', async () => {
      const familyA = await setupFamily('Família A');
      const familyB = await setupFamily('Família B');
      const rewardB = await createReward(familyB.admin.token, familyB.familyId);

      const response = await patchReward(
        familyA.admin.token,
        familyA.familyId,
        rewardB.body.data.id,
        { name: 'Invasão' },
      );

      expect(response.status).toBe(404);

      const intact = await getReward(
        familyB.admin.token,
        familyB.familyId,
        rewardB.body.data.id,
      );

      expect(intact.body.data.name).toBe('Sorvete no fim de semana');
    });

    it('deve rejeitar IDs inválidos na atualização', async () => {
      const { admin, familyId } = await setupFamily();

      const response = await patchReward(admin.token, familyId, 'nao-e-uuid', {
        name: 'Inválido',
      });

      expect(response.status).toBe(400);
    });
  });

  describe('Imagem na atualização', () => {
    it('deve atualizar somente com imagem', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createReward(admin.token, familyId);
      const before = await countRewardImages();

      const response = await patchRewardWithImage(
        admin.token,
        familyId,
        created.body.data.id,
      );

      expect(response.status).toBe(200);
      expect(response.body.data.name).toBe('Sorvete no fim de semana');
      expect(typeof response.body.data.imageUrl).toBe('string');
      expect(await countRewardImages()).toBe(before + 1);

      const stored = await findStoredImage(created.body.data.id);

      expect(stored).not.toBeNull();
      expect(await checkS3ObjectExists(stored!.storageKey)).toBe(true);
    });

    it('deve atualizar campos e imagem na mesma requisição', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createReward(admin.token, familyId);

      const response = await patchRewardWithImage(
        admin.token,
        familyId,
        created.body.data.id,
      )
        .field('name', 'Nome com imagem')
        .field('costPoints', '30');

      expect(response.status).toBe(200);
      expect(response.body.data.name).toBe('Nome com imagem');
      expect(response.body.data.costPoints).toBe(30);
      expect(typeof response.body.data.imageUrl).toBe('string');
    });

    it('deve substituir a imagem e apagar a anterior do bucket e do banco', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createRewardWithImage(admin.token, familyId);
      const oldImage = await findStoredImage(created.body.data.id);
      const oldUrl = created.body.data.imageUrl as string;

      const response = await patchRewardWithImage(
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
      const created = await createRewardWithImage(admin.token, familyId);
      const image = await findStoredImage(created.body.data.id);

      const response = await patchReward(
        admin.token,
        familyId,
        created.body.data.id,
        { name: 'Só o nome' },
      );

      expect(response.status).toBe(200);
      expect(typeof response.body.data.imageUrl).toBe('string');
      expect((await findStoredImage(created.body.data.id))!.storageKey).toBe(
        image!.storageKey,
      );
      expect(await checkS3ObjectExists(image!.storageKey)).toBe(true);
    });

    it('deve remover a imagem com removeImage=true', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createRewardWithImage(admin.token, familyId);
      const image = await findStoredImage(created.body.data.id);

      const response = await patchReward(
        admin.token,
        familyId,
        created.body.data.id,
        { removeImage: true },
      );

      expect(response.status).toBe(200);
      expect(response.body.data.imageUrl).toBeNull();
      expect(await findStoredImage(created.body.data.id)).toBeNull();
      expect(await checkS3ObjectExists(image!.storageKey)).toBe(false);
      expect(
        await prisma.file.findUnique({ where: { id: image!.id } }),
      ).toBeNull();
    });

    it('deve remover a imagem com removeImage=true no multipart', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createRewardWithImage(admin.token, familyId);
      const image = await findStoredImage(created.body.data.id);

      const response = await patchRewardMultipart(
        admin.token,
        familyId,
        created.body.data.id,
      ).field('removeImage', 'true');

      expect(response.status).toBe(200);
      expect(response.body.data.imageUrl).toBeNull();
      expect(await checkS3ObjectExists(image!.storageKey)).toBe(false);
    });

    it('deve aceitar removeImage=true em recompensa sem imagem', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createReward(admin.token, familyId);

      const response = await patchReward(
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
      const created = await createRewardWithImage(admin.token, familyId);
      const image = await findStoredImage(created.body.data.id);

      const response = await patchReward(
        admin.token,
        familyId,
        created.body.data.id,
        { removeImage: false, name: 'Mantém a imagem' },
      );

      expect(response.status).toBe(200);
      expect(typeof response.body.data.imageUrl).toBe('string');
      expect(await checkS3ObjectExists(image!.storageKey)).toBe(true);
    });

    it('deve rejeitar removeImage=true junto com imagem nova e manter a imagem atual', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createRewardWithImage(admin.token, familyId);
      const image = await findStoredImage(created.body.data.id);
      const before = await countRewardImages();

      const response = await patchRewardWithImage(
        admin.token,
        familyId,
        created.body.data.id,
      ).field('removeImage', 'true');

      expect(response.status).toBe(400);
      expect(await countRewardImages()).toBe(before);
      expect((await findStoredImage(created.body.data.id))!.storageKey).toBe(
        image!.storageKey,
      );
      expect(await checkS3ObjectExists(image!.storageKey)).toBe(true);
    });

    it('deve rejeitar arquivo inválido e manter a imagem atual', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createRewardWithImage(admin.token, familyId);
      const image = await findStoredImage(created.body.data.id);
      const before = await countRewardImages();

      const response = await patchRewardWithImage(
        admin.token,
        familyId,
        created.body.data.id,
        INVALID_FORMAT_BUFFER,
        'text/plain',
        'recompensa.txt',
      );

      expect(response.status).toBe(400);
      expect(await countRewardImages()).toBe(before);
      expect(await checkS3ObjectExists(image!.storageKey)).toBe(true);
    });

    it('deve rejeitar imagem acima de 5 MB e manter a imagem atual', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createRewardWithImage(admin.token, familyId);
      const image = await findStoredImage(created.body.data.id);
      const before = await countRewardImages();

      const response = await patchRewardWithImage(
        admin.token,
        familyId,
        created.body.data.id,
        OVERSIZED_IMAGE_BUFFER,
        'image/jpeg',
        'grande.jpg',
      );

      expect(response.status).toBe(400);
      expect(await countRewardImages()).toBe(before);
      expect(await checkS3ObjectExists(image!.storageKey)).toBe(true);
    });

    it('não deve armazenar imagem quando o responsável não pertence à família', async () => {
      const { admin, familyId } = await setupFamily();
      const outsider = await createAndLoginResponsible(
        app,
        unique('outsider-patch-img'),
      );
      const created = await createReward(admin.token, familyId);
      const before = await countRewardImages();

      const response = await patchRewardWithImage(
        outsider.token,
        familyId,
        created.body.data.id,
      );

      expect(response.status).toBe(403);
      expect(await countRewardImages()).toBe(before);
      expect(await findStoredImage(created.body.data.id)).toBeNull();
    });

    it('não deve armazenar imagem quando o conflito de limite é detectado', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createReward(admin.token, familyId, {
        redemptionLimit: 10,
      });

      await setRedeemedQuantity(created.body.data.id, 5);

      const before = await countRewardImages();

      const response = await patchRewardWithImage(
        admin.token,
        familyId,
        created.body.data.id,
      ).field('redemptionLimit', '2');

      expect(response.status).toBe(409);
      expect(await countRewardImages()).toBe(before);
      expect(await findStoredImage(created.body.data.id)).toBeNull();
    });

    it('não deve armazenar imagem quando os dados enviados são inválidos', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createReward(admin.token, familyId);
      const before = await countRewardImages();

      const response = await patchRewardWithImage(
        admin.token,
        familyId,
        created.body.data.id,
      ).field('costPoints', '0');

      expect(response.status).toBe(400);
      expect(await countRewardImages()).toBe(before);
    });

    it('deve manter a imagem antiga funcionando e descartar a nova se o update falhar', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createRewardWithImage(admin.token, familyId);
      const image = await findStoredImage(created.body.data.id);
      const filesBefore = await prisma.file.count();
      const imagesBefore = await countRewardImages();

      jest
        .spyOn(prisma.reward, 'update')
        .mockRejectedValueOnce(new Error('Falha simulada no update'));

      const response = await patchRewardWithImage(
        admin.token,
        familyId,
        created.body.data.id,
      );

      expect(response.status).toBe(500);
      expect(await prisma.file.count()).toBe(filesBefore);
      expect(await countRewardImages()).toBe(imagesBefore);
      expect((await findStoredImage(created.body.data.id))!.storageKey).toBe(
        image!.storageKey,
      );
      expect(await checkS3ObjectExists(image!.storageKey)).toBe(true);

      const current = await getReward(
        admin.token,
        familyId,
        created.body.data.id,
      );

      expect((await fetch(current.body.data.imageUrl)).status).toBe(200);
    });
  });

  describe('Exclusão', () => {
    it('deve excluir a recompensa como administrador', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createReward(admin.token, familyId);

      const response = await deleteReward(
        admin.token,
        familyId,
        created.body.data.id,
      );

      expect(response.status).toBe(200);

      const lookup = await getReward(
        admin.token,
        familyId,
        created.body.data.id,
      );

      expect(lookup.status).toBe(404);
    });

    it('deve permitir que responsável comum exclua a recompensa', async () => {
      const { admin, familyId, inviteCode } = await setupFamily();
      const member = await addMember(inviteCode);
      const created = await createReward(admin.token, familyId);

      const response = await deleteReward(
        member.token,
        familyId,
        created.body.data.id,
      );

      expect(response.status).toBe(200);
      expect(
        await prisma.reward.findUnique({ where: { id: created.body.data.id } }),
      ).toBeNull();
    });

    it('deve remover a recompensa dos detalhes da família', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createReward(admin.token, familyId);

      await deleteReward(admin.token, familyId, created.body.data.id);

      const family = await getFamily(admin.token, familyId);

      expect(
        family.body.data.rewards.map((reward: { id: string }) => reward.id),
      ).not.toContain(created.body.data.id);
    });

    it('deve apagar a imagem do bucket e do banco ao excluir', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createRewardWithImage(admin.token, familyId);
      const image = await findStoredImage(created.body.data.id);

      const response = await deleteReward(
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

    it('deve retornar 404 ao excluir a mesma recompensa duas vezes', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createReward(admin.token, familyId);

      await deleteReward(admin.token, familyId, created.body.data.id);

      const response = await deleteReward(
        admin.token,
        familyId,
        created.body.data.id,
      );

      expect(response.status).toBe(404);
    });

    it('deve rejeitar exclusão sem autenticação', async () => {
      const { admin, familyId } = await setupFamily();
      const created = await createReward(admin.token, familyId);

      const response = await request(app).delete(
        `/family/${familyId}/rewards/${created.body.data.id}`,
      );

      expect(response.status).toBe(401);
    });

    it('deve impedir criança de excluir recompensa', async () => {
      const { admin, familyId } = await setupFamily();
      const child = await addChild(admin.token, familyId);
      const created = await createReward(admin.token, familyId);

      const response = await deleteReward(
        child.token,
        familyId,
        created.body.data.id,
      );

      expect(response.status).toBe(403);
      expect(
        (await getReward(admin.token, familyId, created.body.data.id)).status,
      ).toBe(200);
    });

    it('deve impedir responsável de fora da família de excluir', async () => {
      const { admin, familyId } = await setupFamily();
      const outsider = await createAndLoginResponsible(
        app,
        unique('outsider-delete'),
      );
      const created = await createRewardWithImage(admin.token, familyId);
      const image = await findStoredImage(created.body.data.id);

      const response = await deleteReward(
        outsider.token,
        familyId,
        created.body.data.id,
      );

      expect(response.status).toBe(403);
      expect(
        (await getReward(admin.token, familyId, created.body.data.id)).status,
      ).toBe(200);
      expect(await checkS3ObjectExists(image!.storageKey)).toBe(true);
    });

    it('deve retornar 404 ao excluir recompensa inexistente', async () => {
      const { admin, familyId } = await setupFamily();

      const response = await deleteReward(admin.token, familyId, randomUUID());

      expect(response.status).toBe(404);
    });

    it('deve retornar 404 ao excluir recompensa de outra família sem apagá-la', async () => {
      const familyA = await setupFamily('Família A');
      const familyB = await setupFamily('Família B');
      const rewardB = await createRewardWithImage(
        familyB.admin.token,
        familyB.familyId,
      );
      const image = await findStoredImage(rewardB.body.data.id);

      const response = await deleteReward(
        familyA.admin.token,
        familyA.familyId,
        rewardB.body.data.id,
      );

      expect(response.status).toBe(404);
      expect(
        (
          await getReward(
            familyB.admin.token,
            familyB.familyId,
            rewardB.body.data.id,
          )
        ).status,
      ).toBe(200);
      expect(await checkS3ObjectExists(image!.storageKey)).toBe(true);
    });

    it('deve rejeitar IDs inválidos na exclusão', async () => {
      const { admin, familyId } = await setupFamily();

      const response = await deleteReward(admin.token, familyId, 'nao-e-uuid');

      expect(response.status).toBe(400);
    });
  });

  describe('Regressões', () => {
    it('deve retornar recompensas ativas e inativas com imageUrl real no GET da família para o responsável', async () => {
      const { admin, familyId } = await setupFamily();
      const active = await createRewardWithImage(admin.token, familyId);
      const inactive = await createRewardWithImage(admin.token, familyId).field(
        'active',
        'false',
      );

      const response = await getFamily(admin.token, familyId);

      expect(response.status).toBe(200);

      const rewards = response.body.data.rewards as {
        id: string;
        imageUrl: string | null;
      }[];
      const ids = rewards.map((reward) => reward.id);

      expect(ids).toContain(active.body.data.id);
      expect(ids).toContain(inactive.body.data.id);

      for (const reward of rewards) {
        expect(typeof reward.imageUrl).toBe('string');
        expect(parsePresignedUrl(reward.imageUrl!).hasSignature).toBe(true);
        expect((await fetch(reward.imageUrl!)).status).toBe(200);
      }

      expect(JSON.stringify(response.body)).not.toContain('storageKey');
    });

    it('deve retornar apenas recompensas ativas no GET da família para a criança', async () => {
      const { admin, familyId } = await setupFamily();
      const child = await addChild(admin.token, familyId);
      const active = await createReward(admin.token, familyId);
      const inactive = await createReward(admin.token, familyId, {
        active: false,
      });

      const response = await getFamily(child.token, familyId);

      expect(response.status).toBe(200);

      const ids = response.body.data.rewards.map(
        (reward: { id: string }) => reward.id,
      );

      expect(ids).toContain(active.body.data.id);
      expect(ids).not.toContain(inactive.body.data.id);
    });

    it('deve manter as recompensas acessíveis quando o responsável que as gerenciava exclui a conta', async () => {
      const { admin, familyId, inviteCode } = await setupFamily();
      const member = await addMember(inviteCode);
      const created = await createRewardWithImage(member.token, familyId);
      const image = await findStoredImage(created.body.data.id);

      const deletion = await request(app)
        .delete('/responsible/me')
        .set('Authorization', bearer(member.token));

      expect(deletion.status).toBe(200);

      const response = await getReward(
        admin.token,
        familyId,
        created.body.data.id,
      );

      expect(response.status).toBe(200);
      expect(response.body.data.id).toBe(created.body.data.id);
      expect(await checkS3ObjectExists(image!.storageKey)).toBe(true);
    });

    it('deve remover as imagens das recompensas do bucket ao excluir a família', async () => {
      const { admin, familyId } = await setupFamily();
      const first = await createRewardWithImage(admin.token, familyId);
      const second = await createRewardWithImage(
        admin.token,
        familyId,
        VALID_JPEG_BUFFER,
        'image/jpeg',
        'segunda.jpg',
      );
      const withoutImage = await createReward(admin.token, familyId);
      const firstImage = await findStoredImage(first.body.data.id);
      const secondImage = await findStoredImage(second.body.data.id);

      const response = await request(app)
        .delete(`/family/${familyId}`)
        .set('Authorization', bearer(admin.token));

      expect(response.status).toBe(200);
      expect(
        await prisma.reward.findUnique({
          where: { id: withoutImage.body.data.id },
        }),
      ).toBeNull();
      expect(await checkS3ObjectExists(firstImage!.storageKey)).toBe(false);
      expect(await checkS3ObjectExists(secondImage!.storageKey)).toBe(false);
      expect(
        await prisma.file.findUnique({ where: { id: firstImage!.id } }),
      ).toBeNull();
      expect(
        await prisma.file.findUnique({ where: { id: secondImage!.id } }),
      ).toBeNull();
    });

    it('não deve remover imagens de recompensas de outra família ao excluir uma família', async () => {
      const familyA = await setupFamily('Família A');
      const familyB = await setupFamily('Família B');
      const rewardB = await createRewardWithImage(
        familyB.admin.token,
        familyB.familyId,
      );
      const imageB = await findStoredImage(rewardB.body.data.id);

      await createRewardWithImage(familyA.admin.token, familyA.familyId);

      const response = await request(app)
        .delete(`/family/${familyA.familyId}`)
        .set('Authorization', bearer(familyA.admin.token));

      expect(response.status).toBe(200);
      expect(await checkS3ObjectExists(imageB!.storageKey)).toBe(true);
    });

    it('deve rejeitar redemptionLimit acima de 100000', async () => {
      const { admin, familyId } = await setupFamily();

      const res = await createReward(admin.token, familyId, {
        redemptionLimit: 100_001,
      });

      expect(res.status).toBe(400);
    });
  });
});
