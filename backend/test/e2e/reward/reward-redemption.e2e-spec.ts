import { randomUUID } from 'node:crypto';

import request from 'supertest';

import app from '../../../src/app.js';
import prisma from '../../../src/config/prisma.js';
import {
  createAndLoginChild,
  createAndLoginResponsible,
} from '../../utils/test-helpers.js';

// Prefixo próprio: os e-mails e usernames não podem colidir com os de reward.e2e-spec.ts,
// já que os dois arquivos compartilham o mesmo banco de testes.
let sequence = 0;

function unique(label: string) {
  sequence += 1;

  return `redemption-${label}-${sequence}`;
}

function bearer(token: string) {
  return `Bearer ${token}`;
}

// ---------------------------------------------------------------------------
// Preparação via API
// ---------------------------------------------------------------------------

async function setupFamily(name = 'Família Resgates') {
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

function deleteReward(token: string, familyId: string, rewardId: string) {
  return request(app)
    .delete(`/family/${familyId}/rewards/${rewardId}`)
    .set('Authorization', bearer(token));
}

// ---------------------------------------------------------------------------
// Rotas de resgate
// ---------------------------------------------------------------------------

function requestRedemption(token: string, familyId: string, rewardId: string) {
  return request(app)
    .post(`/family/${familyId}/rewards/${rewardId}/redemptions`)
    .set('Authorization', bearer(token));
}

function listRedemptions(token: string, familyId: string, query = '') {
  return request(app)
    .get(`/family/${familyId}/reward-redemptions${query}`)
    .set('Authorization', bearer(token));
}

function approveRedemption(
  token: string,
  familyId: string,
  redemptionId: string,
) {
  return request(app)
    .post(`/family/${familyId}/reward-redemptions/${redemptionId}/approve`)
    .set('Authorization', bearer(token));
}

function rejectRedemption(
  token: string,
  familyId: string,
  redemptionId: string,
) {
  return request(app)
    .post(`/family/${familyId}/reward-redemptions/${redemptionId}/reject`)
    .set('Authorization', bearer(token));
}

// ---------------------------------------------------------------------------
// Acesso direto ao banco (estado inicial e conferência de efeitos)
// ---------------------------------------------------------------------------

async function findChildId(username: string) {
  const child = await prisma.child.findUniqueOrThrow({
    where: { username },
    select: { id: true },
  });

  return child.id;
}

async function findResponsibleId(email: string) {
  const responsible = await prisma.responsible.findUniqueOrThrow({
    where: { email },
    select: { id: true },
  });

  return responsible.id;
}

async function setPoints(familyId: string, childId: string, points: number) {
  await prisma.familyChild.update({
    where: { familyId_childId: { familyId, childId } },
    data: { points },
  });
}

async function getPoints(familyId: string, childId: string) {
  const link = await prisma.familyChild.findUniqueOrThrow({
    where: { familyId_childId: { familyId, childId } },
    select: { points: true },
  });

  return link.points;
}

async function setRedeemedQuantity(rewardId: string, redeemedQuantity: number) {
  await prisma.reward.update({
    where: { id: rewardId },
    data: { redeemedQuantity },
  });
}

async function getRedeemedQuantity(rewardId: string) {
  const reward = await prisma.reward.findUniqueOrThrow({
    where: { id: rewardId },
    select: { redeemedQuantity: true },
  });

  return reward.redeemedQuantity;
}

async function findRedemption(redemptionId: string) {
  return prisma.rewardRedemption.findUniqueOrThrow({
    where: { id: redemptionId },
  });
}

function countRedemptionsOfChild(childId: string) {
  return prisma.rewardRedemption.count({ where: { childId } });
}

// ---------------------------------------------------------------------------
// Cenários
// ---------------------------------------------------------------------------

type ScenarioOptions = {
  points?: number;
  costPoints?: number;
  redemptionLimit?: number;
};

// Família com administrador, uma criança com saldo e uma recompensa ativa.
async function setupScenario({
  points = 200,
  costPoints = 50,
  redemptionLimit,
}: ScenarioOptions = {}) {
  const { admin, familyId, inviteCode } = await setupFamily();
  const child = await addChild(admin.token, familyId);
  const childId = await findChildId(child.username);

  await setPoints(familyId, childId, points);

  const reward = await createReward(admin.token, familyId, {
    costPoints,
    ...(redemptionLimit !== undefined ? { redemptionLimit } : {}),
  });

  return {
    admin,
    familyId,
    inviteCode,
    child,
    childId,
    rewardId: reward.body.data.id as string,
  };
}

// Adiciona outra criança, com saldo, à família do cenário.
async function addChildWithPoints(
  adminToken: string,
  familyId: string,
  points: number,
) {
  const child = await addChild(adminToken, familyId);
  const childId = await findChildId(child.username);

  await setPoints(familyId, childId, points);

  return { child, childId };
}

// Cenário com uma solicitação já feita e pendente (saldo 200 - 50 = 150, quantidade 1).
async function setupPending(options: ScenarioOptions = {}) {
  const scenario = await setupScenario(options);
  const response = await requestRedemption(
    scenario.child.token,
    scenario.familyId,
    scenario.rewardId,
  );

  return { ...scenario, redemptionId: response.body.data.id as string };
}

describe('Reward redemption', () => {
  describe('Solicitação', () => {
    it('deve criar uma solicitação pendente com o snapshot correto', async () => {
      const s = await setupScenario();

      const response = await requestRedemption(
        s.child.token,
        s.familyId,
        s.rewardId,
      );

      expect(response.status).toBe(201);
      expect(response.body.data).toMatchObject({
        familyId: s.familyId,
        rewardId: s.rewardId,
        rewardName: 'Sorvete no fim de semana',
        costPoints: 50,
        status: 'PENDENTE',
        approvedById: null,
        approvedAt: null,
        child: { id: s.childId, photoUrl: null },
      });

      const stored = await findRedemption(response.body.data.id);

      expect(stored).toMatchObject({
        familyId: s.familyId,
        rewardId: s.rewardId,
        childId: s.childId,
        rewardName: 'Sorvete no fim de semana',
        costPoints: 50,
        status: 'PENDENTE',
      });
    });

    it('deve descontar exatamente costPoints e incrementar redeemedQuantity em 1', async () => {
      const s = await setupScenario({ points: 200, costPoints: 50 });

      const response = await requestRedemption(
        s.child.token,
        s.familyId,
        s.rewardId,
      );

      expect(response.status).toBe(201);
      expect(await getPoints(s.familyId, s.childId)).toBe(150);
      expect(await getRedeemedQuantity(s.rewardId)).toBe(1);
    });

    it('deve retornar 409 com saldo insuficiente, sem alterar saldo nem quantidade', async () => {
      const s = await setupScenario({ points: 49, costPoints: 50 });

      const response = await requestRedemption(
        s.child.token,
        s.familyId,
        s.rewardId,
      );

      expect(response.status).toBe(409);
      expect(await getPoints(s.familyId, s.childId)).toBe(49);
      expect(await getRedeemedQuantity(s.rewardId)).toBe(0);
      expect(await countRedemptionsOfChild(s.childId)).toBe(0);
    });

    it('deve aceitar saldo exatamente igual ao custo', async () => {
      const s = await setupScenario({ points: 50, costPoints: 50 });

      const response = await requestRedemption(
        s.child.token,
        s.familyId,
        s.rewardId,
      );

      expect(response.status).toBe(201);
      expect(await getPoints(s.familyId, s.childId)).toBe(0);
    });

    it('deve retornar 409 com limite esgotado, sem alterar o saldo', async () => {
      const s = await setupScenario({ points: 200, redemptionLimit: 1 });

      await setRedeemedQuantity(s.rewardId, 1);

      const response = await requestRedemption(
        s.child.token,
        s.familyId,
        s.rewardId,
      );

      expect(response.status).toBe(409);
      expect(await getPoints(s.familyId, s.childId)).toBe(200);
      expect(await getRedeemedQuantity(s.rewardId)).toBe(1);
      expect(await countRedemptionsOfChild(s.childId)).toBe(0);
    });

    it('deve retornar 409 na segunda solicitação quando uma pendente consumiu o saldo', async () => {
      const s = await setupScenario({ points: 60, costPoints: 50 });

      const first = await requestRedemption(
        s.child.token,
        s.familyId,
        s.rewardId,
      );
      const second = await requestRedemption(
        s.child.token,
        s.familyId,
        s.rewardId,
      );

      expect(first.status).toBe(201);
      expect(second.status).toBe(409);
      expect(await getPoints(s.familyId, s.childId)).toBe(10);
      expect(await getRedeemedQuantity(s.rewardId)).toBe(1);
      expect(await countRedemptionsOfChild(s.childId)).toBe(1);
    });

    it('deve deixar passar só uma de duas solicitações concorrentes com saldo para apenas uma', async () => {
      const s = await setupScenario({ points: 50, costPoints: 50 });

      const results = await Promise.all([
        requestRedemption(s.child.token, s.familyId, s.rewardId),
        requestRedemption(s.child.token, s.familyId, s.rewardId),
      ]);

      expect(results.map((result) => result.status).sort()).toEqual([201, 409]);
      expect(await getPoints(s.familyId, s.childId)).toBe(0);
      expect(await getRedeemedQuantity(s.rewardId)).toBe(1);
      expect(await countRedemptionsOfChild(s.childId)).toBe(1);
    });

    it('deve deixar passar só uma de duas solicitações concorrentes na última unidade do limite', async () => {
      const s = await setupScenario({ points: 200, redemptionLimit: 1 });
      const other = await addChildWithPoints(s.admin.token, s.familyId, 200);

      const results = await Promise.all([
        requestRedemption(s.child.token, s.familyId, s.rewardId),
        requestRedemption(other.child.token, s.familyId, s.rewardId),
      ]);

      expect(results.map((result) => result.status).sort()).toEqual([201, 409]);
      expect(await getRedeemedQuantity(s.rewardId)).toBe(1);

      // Quem perdeu a corrida não pode ter perdido pontos: a transação é revertida.
      const balances = [
        await getPoints(s.familyId, s.childId),
        await getPoints(s.familyId, other.childId),
      ].sort((a, b) => a - b);

      expect(balances).toEqual([150, 200]);
    });

    it('não deve deixar pendentes de uma criança afetarem outra criança nem outra família', async () => {
      const a = await setupScenario({ points: 100, costPoints: 50 });
      const sibling = await addChildWithPoints(a.admin.token, a.familyId, 100);
      const b = await setupScenario({ points: 100, costPoints: 50 });

      const first = await requestRedemption(
        a.child.token,
        a.familyId,
        a.rewardId,
      );

      expect(first.status).toBe(201);
      expect(await getPoints(a.familyId, sibling.childId)).toBe(100);
      expect(await getPoints(b.familyId, b.childId)).toBe(100);
      expect(await getRedeemedQuantity(b.rewardId)).toBe(0);

      const second = await requestRedemption(
        sibling.child.token,
        a.familyId,
        a.rewardId,
      );
      const third = await requestRedemption(
        b.child.token,
        b.familyId,
        b.rewardId,
      );

      expect(second.status).toBe(201);
      expect(third.status).toBe(201);
      expect(await getRedeemedQuantity(a.rewardId)).toBe(2);
      expect(await getRedeemedQuantity(b.rewardId)).toBe(1);
    });

    it('deve retornar 404 para recompensa inativa', async () => {
      const s = await setupScenario();
      const inactive = await createReward(s.admin.token, s.familyId, {
        active: false,
      });

      const response = await requestRedemption(
        s.child.token,
        s.familyId,
        inactive.body.data.id,
      );

      expect(response.status).toBe(404);
      expect(await getPoints(s.familyId, s.childId)).toBe(200);
      expect(await countRedemptionsOfChild(s.childId)).toBe(0);
    });

    it('deve retornar 404 para recompensa de outra família', async () => {
      const a = await setupScenario();
      const b = await setupScenario();

      const response = await requestRedemption(
        a.child.token,
        a.familyId,
        b.rewardId,
      );

      expect(response.status).toBe(404);
      expect(await getPoints(a.familyId, a.childId)).toBe(200);
      expect(await getRedeemedQuantity(b.rewardId)).toBe(0);
    });

    it('deve retornar 404 para recompensa inexistente', async () => {
      const s = await setupScenario();

      const response = await requestRedemption(
        s.child.token,
        s.familyId,
        randomUUID(),
      );

      expect(response.status).toBe(404);
    });

    it('deve impedir responsável de solicitar resgate', async () => {
      const s = await setupScenario();

      const response = await requestRedemption(
        s.admin.token,
        s.familyId,
        s.rewardId,
      );

      expect(response.status).toBe(403);
      expect(await getRedeemedQuantity(s.rewardId)).toBe(0);
    });

    it('deve retornar 404 para criança que não pertence à família', async () => {
      const s = await setupScenario();
      const outsider = await createAndLoginChild(app, unique('outside'));

      const response = await requestRedemption(
        outsider.token,
        s.familyId,
        s.rewardId,
      );

      expect(response.status).toBe(404);
      expect(await getRedeemedQuantity(s.rewardId)).toBe(0);
    });

    it('deve rejeitar ids inválidos com 400', async () => {
      const s = await setupScenario();

      const invalidReward = await requestRedemption(
        s.child.token,
        s.familyId,
        'nao-e-uuid',
      );
      const invalidFamily = await requestRedemption(
        s.child.token,
        'nao-e-uuid',
        s.rewardId,
      );

      expect(invalidReward.status).toBe(400);
      expect(invalidFamily.status).toBe(400);
    });

    it('deve rejeitar solicitação sem autenticação', async () => {
      const s = await setupScenario();

      const response = await request(app).post(
        `/family/${s.familyId}/rewards/${s.rewardId}/redemptions`,
      );

      expect(response.status).toBe(401);
    });
  });

  describe('Aprovação', () => {
    it('deve mudar o status para APROVADO sem alterar saldo nem redeemedQuantity', async () => {
      const s = await setupPending();

      const response = await approveRedemption(
        s.admin.token,
        s.familyId,
        s.redemptionId,
      );

      expect(response.status).toBe(200);
      expect(response.body.data.status).toBe('APROVADO');
      expect(response.body.data.approvedById).toBe(
        await findResponsibleId(s.admin.email),
      );
      expect(response.body.data.approvedAt).not.toBeNull();
      expect(await getPoints(s.familyId, s.childId)).toBe(150);
      expect(await getRedeemedQuantity(s.rewardId)).toBe(1);
    });

    it('deve retornar 409 na segunda aprovação', async () => {
      const s = await setupPending();

      await approveRedemption(s.admin.token, s.familyId, s.redemptionId);

      const second = await approveRedemption(
        s.admin.token,
        s.familyId,
        s.redemptionId,
      );

      expect(second.status).toBe(409);
      expect(await getPoints(s.familyId, s.childId)).toBe(150);
      expect(await getRedeemedQuantity(s.rewardId)).toBe(1);
    });

    it('deve deixar passar só uma de duas aprovações concorrentes', async () => {
      const s = await setupPending();

      const results = await Promise.all([
        approveRedemption(s.admin.token, s.familyId, s.redemptionId),
        approveRedemption(s.admin.token, s.familyId, s.redemptionId),
      ]);

      expect(results.map((result) => result.status).sort()).toEqual([200, 409]);
      expect(await getPoints(s.familyId, s.childId)).toBe(150);
      expect(await getRedeemedQuantity(s.rewardId)).toBe(1);
    });

    it('deve permitir que o administrador e um responsável comum aprovem', async () => {
      const byAdmin = await setupPending();
      const byMember = await setupPending();
      const member = await addMember(byMember.inviteCode);

      const adminResponse = await approveRedemption(
        byAdmin.admin.token,
        byAdmin.familyId,
        byAdmin.redemptionId,
      );
      const memberResponse = await approveRedemption(
        member.token,
        byMember.familyId,
        byMember.redemptionId,
      );

      expect(adminResponse.status).toBe(200);
      expect(memberResponse.status).toBe(200);
      expect(memberResponse.body.data.approvedById).toBe(
        await findResponsibleId(member.email),
      );
    });

    it('deve impedir criança de aprovar', async () => {
      const s = await setupPending();

      const response = await approveRedemption(
        s.child.token,
        s.familyId,
        s.redemptionId,
      );

      expect(response.status).toBe(403);
      expect((await findRedemption(s.redemptionId)).status).toBe('PENDENTE');
    });

    it('deve impedir responsável de fora da família de aprovar', async () => {
      const s = await setupPending();
      const outsider = await createAndLoginResponsible(app, unique('outsider'));

      const response = await approveRedemption(
        outsider.token,
        s.familyId,
        s.redemptionId,
      );

      expect(response.status).toBe(403);
      expect((await findRedemption(s.redemptionId)).status).toBe('PENDENTE');
    });

    it('deve retornar 404 para resgate de outra família', async () => {
      const a = await setupPending();
      const b = await setupScenario();

      const response = await approveRedemption(
        b.admin.token,
        b.familyId,
        a.redemptionId,
      );

      expect(response.status).toBe(404);
      expect((await findRedemption(a.redemptionId)).status).toBe('PENDENTE');
    });

    it('deve retornar 404 para resgate inexistente', async () => {
      const s = await setupScenario();

      const response = await approveRedemption(
        s.admin.token,
        s.familyId,
        randomUUID(),
      );

      expect(response.status).toBe(404);
    });

    it('deve aprovar mesmo com a recompensa inativada depois da solicitação', async () => {
      const s = await setupPending();

      await patchReward(s.admin.token, s.familyId, s.rewardId, {
        active: false,
      });

      const response = await approveRedemption(
        s.admin.token,
        s.familyId,
        s.redemptionId,
      );

      expect(response.status).toBe(200);
      expect(response.body.data.status).toBe('APROVADO');
    });

    it('deve aprovar mesmo com a recompensa excluída depois da solicitação', async () => {
      const s = await setupPending();

      const deletion = await deleteReward(
        s.admin.token,
        s.familyId,
        s.rewardId,
      );

      expect(deletion.status).toBe(200);

      const response = await approveRedemption(
        s.admin.token,
        s.familyId,
        s.redemptionId,
      );

      expect(response.status).toBe(200);
      expect(response.body.data.status).toBe('APROVADO');
      expect(response.body.data.rewardId).toBeNull();
      expect(response.body.data.rewardName).toBe('Sorvete no fim de semana');
      expect(await getPoints(s.familyId, s.childId)).toBe(150);
    });

    it('deve rejeitar ids inválidos com 400 e requisição sem token com 401', async () => {
      const s = await setupPending();

      const invalid = await approveRedemption(
        s.admin.token,
        s.familyId,
        'nao-e-uuid',
      );
      const anonymous = await request(app).post(
        `/family/${s.familyId}/reward-redemptions/${s.redemptionId}/approve`,
      );

      expect(invalid.status).toBe(400);
      expect(anonymous.status).toBe(401);
    });
  });

  describe('Recusa', () => {
    it('deve mudar o status para RECUSADO e devolver saldo e quantidade ao valor anterior', async () => {
      const s = await setupPending();

      expect(await getPoints(s.familyId, s.childId)).toBe(150);
      expect(await getRedeemedQuantity(s.rewardId)).toBe(1);

      const response = await rejectRedemption(
        s.admin.token,
        s.familyId,
        s.redemptionId,
      );

      expect(response.status).toBe(200);
      expect(response.body.data.status).toBe('RECUSADO');
      expect(response.body.data.approvedById).toBe(
        await findResponsibleId(s.admin.email),
      );
      expect(response.body.data.approvedAt).not.toBeNull();
      expect(await getPoints(s.familyId, s.childId)).toBe(200);
      expect(await getRedeemedQuantity(s.rewardId)).toBe(0);
    });

    it('deve retornar 409 ao recusar algo já aprovado', async () => {
      const s = await setupPending();

      await approveRedemption(s.admin.token, s.familyId, s.redemptionId);

      const response = await rejectRedemption(
        s.admin.token,
        s.familyId,
        s.redemptionId,
      );

      expect(response.status).toBe(409);
      expect((await findRedemption(s.redemptionId)).status).toBe('APROVADO');
      expect(await getPoints(s.familyId, s.childId)).toBe(150);
      expect(await getRedeemedQuantity(s.rewardId)).toBe(1);
    });

    it('deve retornar 409 ao recusar algo já recusado, sem devolver pontos duas vezes', async () => {
      const s = await setupPending();

      await rejectRedemption(s.admin.token, s.familyId, s.redemptionId);

      const second = await rejectRedemption(
        s.admin.token,
        s.familyId,
        s.redemptionId,
      );

      expect(second.status).toBe(409);
      expect(await getPoints(s.familyId, s.childId)).toBe(200);
      expect(await getRedeemedQuantity(s.rewardId)).toBe(0);
    });

    it('deve devolver os pontos uma única vez com duas recusas concorrentes', async () => {
      const s = await setupPending();

      const results = await Promise.all([
        rejectRedemption(s.admin.token, s.familyId, s.redemptionId),
        rejectRedemption(s.admin.token, s.familyId, s.redemptionId),
      ]);

      expect(results.map((result) => result.status).sort()).toEqual([200, 409]);
      expect(await getPoints(s.familyId, s.childId)).toBe(200);
      expect(await getRedeemedQuantity(s.rewardId)).toBe(0);
    });

    it('deve deixar vencer só uma operação entre aprovar e recusar concorrentes', async () => {
      const s = await setupPending();

      const [approval, rejection] = await Promise.all([
        approveRedemption(s.admin.token, s.familyId, s.redemptionId),
        rejectRedemption(s.admin.token, s.familyId, s.redemptionId),
      ]);

      expect([approval.status, rejection.status].sort()).toEqual([200, 409]);

      const approved = approval.status === 200;

      expect((await findRedemption(s.redemptionId)).status).toBe(
        approved ? 'APROVADO' : 'RECUSADO',
      );
      // Se a recusa venceu, os pontos voltaram uma única vez; se a aprovação venceu, nada voltou.
      expect(await getPoints(s.familyId, s.childId)).toBe(approved ? 150 : 200);
      expect(await getRedeemedQuantity(s.rewardId)).toBe(approved ? 1 : 0);
    });

    it('deve devolver os pontos sem erro quando a recompensa foi excluída, sem alterar nenhuma quantidade', async () => {
      const s = await setupPending();
      const other = await createReward(s.admin.token, s.familyId);

      await deleteReward(s.admin.token, s.familyId, s.rewardId);

      const response = await rejectRedemption(
        s.admin.token,
        s.familyId,
        s.redemptionId,
      );

      expect(response.status).toBe(200);
      expect(response.body.data.status).toBe('RECUSADO');
      expect(response.body.data.rewardId).toBeNull();
      expect(await getPoints(s.familyId, s.childId)).toBe(200);
      expect(await getRedeemedQuantity(other.body.data.id)).toBe(0);
    });

    it('não deve gerar erro ao recusar quando a criança saiu da família e deve devolver os pontos preservados', async () => {
      const s = await setupPending();

      const leaveRes = await request(app)
        .delete(`/family/${s.familyId}/membership`)
        .set('Authorization', bearer(s.child.token));
      expect(leaveRes.status).toBe(200);

      const response = await rejectRedemption(
        s.admin.token,
        s.familyId,
        s.redemptionId,
      );

      expect(response.status).toBe(200);
      expect(response.body.data.status).toBe('RECUSADO');
      expect(await getRedeemedQuantity(s.rewardId)).toBe(0);

      const preservedLink = await prisma.familyChild.findUnique({
        where: {
          familyId_childId: { familyId: s.familyId, childId: s.childId },
        },
      });
      expect(preservedLink).not.toBeNull();
      expect(preservedLink?.leftAt).not.toBeNull();
      expect(preservedLink?.points).toBe(200);

      // Ao reentrar na família, o saldo devolvido está intacto
      const rejoinRes = await request(app)
        .post('/family/join')
        .set('Authorization', bearer(s.child.token))
        .send({ inviteCode: s.inviteCode });
      expect(rejoinRes.status).toBe(200);
      const pointsRes = await request(app)
        .get(`/family/${s.familyId}/children/${s.childId}/points`)
        .set('Authorization', bearer(s.child.token));
      expect(pointsRes.status).toBe(200);
      expect(pointsRes.body.data.points).toBe(200);
    });

    it('deve permitir que um responsável comum recuse', async () => {
      const s = await setupPending();
      const member = await addMember(s.inviteCode);

      const response = await rejectRedemption(
        member.token,
        s.familyId,
        s.redemptionId,
      );

      expect(response.status).toBe(200);
      expect(response.body.data.status).toBe('RECUSADO');
    });

    it('deve impedir criança de recusar', async () => {
      const s = await setupPending();

      const response = await rejectRedemption(
        s.child.token,
        s.familyId,
        s.redemptionId,
      );

      expect(response.status).toBe(403);
      expect((await findRedemption(s.redemptionId)).status).toBe('PENDENTE');
      expect(await getPoints(s.familyId, s.childId)).toBe(150);
    });

    it('deve impedir responsável de fora da família de recusar', async () => {
      const s = await setupPending();
      const outsider = await createAndLoginResponsible(app, unique('outsider'));

      const response = await rejectRedemption(
        outsider.token,
        s.familyId,
        s.redemptionId,
      );

      expect(response.status).toBe(403);
      expect((await findRedemption(s.redemptionId)).status).toBe('PENDENTE');
    });

    it('deve retornar 404 para resgate de outra família, sem devolver pontos', async () => {
      const a = await setupPending();
      const b = await setupScenario();

      const response = await rejectRedemption(
        b.admin.token,
        b.familyId,
        a.redemptionId,
      );

      expect(response.status).toBe(404);
      expect((await findRedemption(a.redemptionId)).status).toBe('PENDENTE');
      expect(await getPoints(a.familyId, a.childId)).toBe(150);
    });

    it('deve rejeitar ids inválidos com 400 e requisição sem token com 401', async () => {
      const s = await setupPending();

      const invalid = await rejectRedemption(
        s.admin.token,
        s.familyId,
        'nao-e-uuid',
      );
      const anonymous = await request(app).post(
        `/family/${s.familyId}/reward-redemptions/${s.redemptionId}/reject`,
      );

      expect(invalid.status).toBe(400);
      expect(anonymous.status).toBe(401);
    });
  });

  describe('Listagem', () => {
    // Duas crianças com um resgate pendente cada, na mesma família.
    async function setupTwoChildrenPending() {
      const s = await setupScenario({ points: 200, costPoints: 50 });
      const other = await addChildWithPoints(s.admin.token, s.familyId, 200);

      const first = await requestRedemption(
        s.child.token,
        s.familyId,
        s.rewardId,
      );
      const second = await requestRedemption(
        other.child.token,
        s.familyId,
        s.rewardId,
      );

      return {
        ...s,
        other,
        firstId: first.body.data.id as string,
        secondId: second.body.data.id as string,
      };
    }

    const idsOf = (response: { body: { data: { id: string }[] } }) =>
      response.body.data.map((item) => item.id);

    it('deve listar todos os resgates da família para o responsável', async () => {
      const s = await setupTwoChildrenPending();

      const response = await listRedemptions(s.admin.token, s.familyId);

      expect(response.status).toBe(200);
      expect(idsOf(response).sort()).toEqual([s.firstId, s.secondId].sort());
    });

    it('deve listar para um responsável comum', async () => {
      const s = await setupTwoChildrenPending();
      const member = await addMember(s.inviteCode);

      const response = await listRedemptions(member.token, s.familyId);

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveLength(2);
    });

    it('deve listar só os resgates da própria criança', async () => {
      const s = await setupTwoChildrenPending();

      const first = await listRedemptions(s.child.token, s.familyId);
      const second = await listRedemptions(s.other.child.token, s.familyId);

      expect(first.status).toBe(200);
      expect(idsOf(first)).toEqual([s.firstId]);
      expect(idsOf(second)).toEqual([s.secondId]);
    });

    it('deve ignorar o filtro childId de outra criança quando quem consulta é uma criança', async () => {
      const s = await setupTwoChildrenPending();

      const response = await listRedemptions(
        s.child.token,
        s.familyId,
        `?childId=${s.other.childId}`,
      );

      expect(response.status).toBe(200);
      expect(idsOf(response)).toEqual([s.firstId]);
    });

    it('deve filtrar por status', async () => {
      const s = await setupTwoChildrenPending();

      await approveRedemption(s.admin.token, s.familyId, s.firstId);

      const pending = await listRedemptions(
        s.admin.token,
        s.familyId,
        '?status=PENDENTE',
      );
      const approved = await listRedemptions(
        s.admin.token,
        s.familyId,
        '?status=APROVADO',
      );
      const rejected = await listRedemptions(
        s.admin.token,
        s.familyId,
        '?status=RECUSADO',
      );

      expect(idsOf(pending)).toEqual([s.secondId]);
      expect(idsOf(approved)).toEqual([s.firstId]);
      expect(rejected.body.data).toEqual([]);
    });

    it('deve filtrar por childId', async () => {
      const s = await setupTwoChildrenPending();

      const response = await listRedemptions(
        s.admin.token,
        s.familyId,
        `?childId=${s.other.childId}`,
      );

      expect(response.status).toBe(200);
      expect(idsOf(response)).toEqual([s.secondId]);
    });

    it('deve combinar os filtros de status e childId', async () => {
      const s = await setupTwoChildrenPending();

      await approveRedemption(s.admin.token, s.familyId, s.firstId);

      const match = await listRedemptions(
        s.admin.token,
        s.familyId,
        `?status=APROVADO&childId=${s.childId}`,
      );
      const noMatch = await listRedemptions(
        s.admin.token,
        s.familyId,
        `?status=APROVADO&childId=${s.other.childId}`,
      );

      expect(idsOf(match)).toEqual([s.firstId]);
      expect(noMatch.body.data).toEqual([]);
    });

    it('deve retornar os dados necessários para aprovar ou recusar os pendentes', async () => {
      const s = await setupTwoChildrenPending();

      const response = await listRedemptions(
        s.admin.token,
        s.familyId,
        `?status=PENDENTE&childId=${s.childId}`,
      );

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0]).toMatchObject({
        id: s.firstId,
        familyId: s.familyId,
        rewardId: s.rewardId,
        rewardName: 'Sorvete no fim de semana',
        costPoints: 50,
        status: 'PENDENTE',
        approvedById: null,
        approvedAt: null,
        child: { id: s.childId, photoUrl: null },
      });
      expect(typeof response.body.data[0].child.name).toBe('string');
      expect(JSON.stringify(response.body)).not.toContain('loginCode');
    });

    it('não deve listar resgates de outra família', async () => {
      const a = await setupTwoChildrenPending();
      const b = await setupPending();

      const response = await listRedemptions(a.admin.token, a.familyId);

      expect(idsOf(response)).not.toContain(b.redemptionId);
    });

    it('deve retornar lista vazia quando não há resgates', async () => {
      const s = await setupScenario();

      const response = await listRedemptions(s.admin.token, s.familyId);

      expect(response.status).toBe(200);
      expect(response.body.data).toEqual([]);
    });

    it('deve rejeitar filtros inválidos com 400', async () => {
      const s = await setupScenario();

      const status = await listRedemptions(
        s.admin.token,
        s.familyId,
        '?status=INVALIDO',
      );
      const childId = await listRedemptions(
        s.admin.token,
        s.familyId,
        '?childId=nao-e-uuid',
      );

      expect(status.status).toBe(400);
      expect(childId.status).toBe(400);
    });

    it('deve rejeitar listagem sem token, de responsável de fora e de criança de fora', async () => {
      const s = await setupScenario();
      const outsider = await createAndLoginResponsible(app, unique('outsider'));
      const outsiderChild = await createAndLoginChild(app, unique('outside'));

      const anonymous = await request(app).get(
        `/family/${s.familyId}/reward-redemptions`,
      );
      const responsible = await listRedemptions(outsider.token, s.familyId);
      const child = await listRedemptions(outsiderChild.token, s.familyId);

      expect(anonymous.status).toBe(401);
      expect(responsible.status).toBe(403);
      expect(child.status).toBe(404);
    });

    it('deve rejeitar familyId inválido com 400', async () => {
      const s = await setupScenario();

      const response = await listRedemptions(s.admin.token, 'nao-e-uuid');

      expect(response.status).toBe(400);
    });
  });

  describe('Regressões', () => {
    it('deve manter os resgates com rewardId nulo e o snapshot intacto ao excluir a recompensa', async () => {
      const s = await setupPending();

      const deletion = await deleteReward(
        s.admin.token,
        s.familyId,
        s.rewardId,
      );

      expect(deletion.status).toBe(200);

      const stored = await findRedemption(s.redemptionId);

      expect(stored).toMatchObject({
        rewardId: null,
        rewardName: 'Sorvete no fim de semana',
        costPoints: 50,
        status: 'PENDENTE',
      });

      const listing = await listRedemptions(s.admin.token, s.familyId);

      expect(listing.body.data).toHaveLength(1);
      expect(listing.body.data[0]).toMatchObject({
        id: s.redemptionId,
        rewardId: null,
        rewardName: 'Sorvete no fim de semana',
        costPoints: 50,
      });
    });

    it('não deve alterar resgates antigos ao mudar custo ou nome da recompensa', async () => {
      const s = await setupPending();

      const update = await patchReward(s.admin.token, s.familyId, s.rewardId, {
        name: 'Nome novo',
        costPoints: 999,
      });

      expect(update.status).toBe(200);

      const stored = await findRedemption(s.redemptionId);

      expect(stored.rewardName).toBe('Sorvete no fim de semana');
      expect(stored.costPoints).toBe(50);

      // A recusa devolve o custo do snapshot, não o custo atual da recompensa.
      const response = await rejectRedemption(
        s.admin.token,
        s.familyId,
        s.redemptionId,
      );

      expect(response.status).toBe(200);
      expect(await getPoints(s.familyId, s.childId)).toBe(200);
    });

    it('deve remover os resgates ao excluir a família', async () => {
      const s = await setupPending();

      const response = await request(app)
        .delete(`/family/${s.familyId}`)
        .set('Authorization', bearer(s.admin.token));

      expect(response.status).toBe(200);
      expect(
        await prisma.rewardRedemption.count({
          where: { familyId: s.familyId },
        }),
      ).toBe(0);
    });

    it('deve remover os resgates ao excluir a criança', async () => {
      const s = await setupPending();

      // Exclusão direta no banco: o que se verifica aqui é o onDelete: Cascade do schema.
      await prisma.child.delete({ where: { id: s.childId } });

      expect(await countRedemptionsOfChild(s.childId)).toBe(0);
      expect(
        await prisma.rewardRedemption.findUnique({
          where: { id: s.redemptionId },
        }),
      ).toBeNull();
    });

    it('deve manter o resgate com approvedById nulo ao excluir o responsável que aprovou', async () => {
      const s = await setupPending();
      const member = await addMember(s.inviteCode);

      const approval = await approveRedemption(
        member.token,
        s.familyId,
        s.redemptionId,
      );

      expect(approval.status).toBe(200);
      expect(
        (await findRedemption(s.redemptionId)).approvedById,
      ).not.toBeNull();

      const deletion = await request(app)
        .delete('/responsible/me')
        .set('Authorization', bearer(member.token));

      expect(deletion.status).toBe(200);

      const stored = await findRedemption(s.redemptionId);

      expect(stored.approvedById).toBeNull();
      expect(stored.status).toBe('APROVADO');
    });

    it('deve retornar 409 ao reduzir redemptionLimit abaixo de redeemedQuantity, que inclui pendentes', async () => {
      const s = await setupScenario({ points: 200, redemptionLimit: 3 });

      await requestRedemption(s.child.token, s.familyId, s.rewardId);
      await requestRedemption(s.child.token, s.familyId, s.rewardId);

      expect(await getRedeemedQuantity(s.rewardId)).toBe(2);

      const below = await patchReward(s.admin.token, s.familyId, s.rewardId, {
        redemptionLimit: 1,
      });
      const equal = await patchReward(s.admin.token, s.familyId, s.rewardId, {
        redemptionLimit: 2,
      });

      expect(below.status).toBe(409);
      expect(equal.status).toBe(200);
      expect(equal.body.data.redemptionLimit).toBe(2);
    });

    it('não deve manter reservados pontos nem unidades de resgates recusados', async () => {
      const s = await setupScenario({ points: 50, redemptionLimit: 1 });

      const first = await requestRedemption(
        s.child.token,
        s.familyId,
        s.rewardId,
      );

      expect(first.status).toBe(201);

      // Com o saldo e a única unidade reservados, uma nova solicitação não passa.
      const blocked = await requestRedemption(
        s.child.token,
        s.familyId,
        s.rewardId,
      );

      expect(blocked.status).toBe(409);

      await rejectRedemption(s.admin.token, s.familyId, first.body.data.id);

      expect(await getPoints(s.familyId, s.childId)).toBe(50);
      expect(await getRedeemedQuantity(s.rewardId)).toBe(0);

      const again = await requestRedemption(
        s.child.token,
        s.familyId,
        s.rewardId,
      );

      expect(again.status).toBe(201);
    });
  });
});
