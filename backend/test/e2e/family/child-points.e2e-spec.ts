import { randomUUID } from 'node:crypto';

import request from 'supertest';

import app from '../../../src/app.js';
import prisma from '../../../src/config/prisma.js';
import {
  createAndLoginChild,
  createAndLoginResponsible,
} from '../../utils/test-helpers.js';

let sequence = 0;

function unique(label: string) {
  sequence += 1;

  return `points-${label}-${sequence}`;
}

function bearer(token: string) {
  return `Bearer ${token}`;
}

function pointsPath(familyId: string, childId: string) {
  return `/family/${familyId}/children/${childId}/points`;
}

async function setupFamily(name = 'Família Pontos') {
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

async function linkExistingChild(
  adminToken: string,
  familyId: string,
  username: string,
) {
  await request(app)
    .post(`/family/${familyId}/children`)
    .set('Authorization', bearer(adminToken))
    .send({ username });
}

async function setChildPoints(
  familyId: string,
  childId: string,
  points: number,
) {
  await prisma.familyChild.update({
    where: { familyId_childId: { familyId, childId } },
    data: { points },
  });
}

describe('Family Child Points (GET /family/:familyId/children/:childId/points)', () => {
  it('deve permitir que o administrador da família consulte o saldo de uma criança da família', async () => {
    const { admin, familyId } = await setupFamily();
    const child = await addChild(admin.token, familyId);
    const childId = child.childUser.id as string;

    await setChildPoints(familyId, childId, 120);

    const response = await request(app)
      .get(pointsPath(familyId, childId))
      .set('Authorization', bearer(admin.token));

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      success: true,
      code: 'FETCHED',
      data: {
        childId,
        familyId,
        points: 120,
      },
    });
  });

  it('deve permitir que um responsável comum (não admin) consulte o saldo de uma criança da família', async () => {
    const { admin, familyId, inviteCode } = await setupFamily();
    const member = await addMember(inviteCode);
    const child = await addChild(admin.token, familyId);
    const childId = child.childUser.id as string;

    await setChildPoints(familyId, childId, 45);

    const response = await request(app)
      .get(pointsPath(familyId, childId))
      .set('Authorization', bearer(member.token));

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({
      childId,
      familyId,
      points: 45,
    });
  });

  it('deve permitir que a criança consulte o próprio saldo', async () => {
    const { admin, familyId } = await setupFamily();
    const child = await addChild(admin.token, familyId);
    const childId = child.childUser.id as string;

    await setChildPoints(familyId, childId, 75);

    const response = await request(app)
      .get(pointsPath(familyId, childId))
      .set('Authorization', bearer(child.token));

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({
      childId,
      familyId,
      points: 75,
    });
  });

  it('deve permitir que uma criança consulte o saldo de outra criança ativa da mesma família', async () => {
    const { admin, familyId } = await setupFamily();
    const child1 = await addChild(admin.token, familyId);
    const child2 = await addChild(admin.token, familyId);
    const child2Id = child2.childUser.id as string;

    await setChildPoints(familyId, child2Id, 42);

    const response = await request(app)
      .get(pointsPath(familyId, child2Id))
      .set('Authorization', bearer(child1.token));

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({
      childId: child2Id,
      familyId,
      points: 42,
    });
  });

  it('deve retornar 404 quando uma criança que não pertence à família tenta consultar saldo', async () => {
    const { admin, familyId } = await setupFamily();
    const outsiderChild = await createAndLoginChild(app, unique('outsider-c'));

    const response = await request(app)
      .get(pointsPath(familyId, outsiderChild.childUser.id as string))
      .set('Authorization', bearer(outsiderChild.token));

    expect(response.status).toBe(404);

    // Também garante que não vaza caso passe o ID de uma criança real da família
    const memberChild = await addChild(admin.token, familyId);
    const responseOther = await request(app)
      .get(pointsPath(familyId, memberChild.childUser.id as string))
      .set('Authorization', bearer(outsiderChild.token));

    expect(responseOther.status).toBe(404);
  });

  it('deve retornar 403 quando um responsável que não pertence à família tenta consultar saldo', async () => {
    const { admin, familyId } = await setupFamily();
    const child = await addChild(admin.token, familyId);
    const outsider = await createAndLoginResponsible(app, unique('outsider-r'));

    const response = await request(app)
      .get(pointsPath(familyId, child.childUser.id as string))
      .set('Authorization', bearer(outsider.token));

    expect(response.status).toBe(403);
  });

  it('deve retornar 404 quando a criança existe mas não está vinculada à família', async () => {
    const { admin, familyId } = await setupFamily();
    const unlinkedChild = await createAndLoginChild(app, unique('unlinked'));

    const response = await request(app)
      .get(pointsPath(familyId, unlinkedChild.childUser.id as string))
      .set('Authorization', bearer(admin.token));

    expect(response.status).toBe(404);
  });

  it('deve retornar 400 para familyId ou childId com formato inválido', async () => {
    const { admin, familyId } = await setupFamily();

    const invalidFamily = await request(app)
      .get(pointsPath('nao-e-uuid', randomUUID()))
      .set('Authorization', bearer(admin.token));

    const invalidChild = await request(app)
      .get(pointsPath(familyId, 'nao-e-uuid'))
      .set('Authorization', bearer(admin.token));

    expect(invalidFamily.status).toBe(400);
    expect(invalidChild.status).toBe(400);
  });

  it('deve retornar 401 sem token de autenticação', async () => {
    const { admin, familyId } = await setupFamily();
    const child = await addChild(admin.token, familyId);

    const response = await request(app).get(
      pointsPath(familyId, child.childUser.id as string),
    );

    expect(response.status).toBe(401);
  });

  it('deve retornar saldo individual por família quando a criança participa de duas famílias', async () => {
    const familyA = await setupFamily('Família A');
    const familyB = await setupFamily('Família B');
    const child = await addChild(familyA.admin.token, familyA.familyId);
    const childId = child.childUser.id as string;

    await linkExistingChild(
      familyB.admin.token,
      familyB.familyId,
      child.username,
    );

    await setChildPoints(familyA.familyId, childId, 100);
    await setChildPoints(familyB.familyId, childId, 25);

    const resA = await request(app)
      .get(pointsPath(familyA.familyId, childId))
      .set('Authorization', bearer(child.token));

    const resB = await request(app)
      .get(pointsPath(familyB.familyId, childId))
      .set('Authorization', bearer(child.token));

    expect(resA.status).toBe(200);
    expect(resA.body.data).toEqual({
      childId,
      familyId: familyA.familyId,
      points: 100,
    });

    expect(resB.status).toBe(200);
    expect(resB.body.data).toEqual({
      childId,
      familyId: familyB.familyId,
      points: 25,
    });
  });

  it('deve refletir aumento de pontos após aprovação de uma tarefa', async () => {
    const { admin, familyId } = await setupFamily();
    const child = await addChild(admin.token, familyId);
    const childId = child.childUser.id as string;

    const before = await request(app)
      .get(pointsPath(familyId, childId))
      .set('Authorization', bearer(child.token));

    expect(before.status).toBe(200);
    expect(before.body.data.points).toBe(0);

    const task = await request(app)
      .post(`/family/${familyId}/tasks`)
      .set('Authorization', bearer(admin.token))
      .send({
        title: 'Arrumar a mesa',
        category: 'AJUDA_DOMESTICA',
        points: 30,
        requiredProof: false,
      });

    const submission = await request(app)
      .post(`/family/${familyId}/tasks/${task.body.data.id}/completions`)
      .set('Authorization', bearer(child.token));

    await request(app)
      .patch(
        `/family/${familyId}/completions/${submission.body.data.id}/approve`,
      )
      .set('Authorization', bearer(admin.token));

    const after = await request(app)
      .get(pointsPath(familyId, childId))
      .set('Authorization', bearer(child.token));

    expect(after.status).toBe(200);
    expect(after.body.data).toEqual({
      childId,
      familyId,
      points: 30,
    });
  });
});
