import { randomUUID } from 'node:crypto';

import { jest } from '@jest/globals';
import request from 'supertest';

import app from '../../../src/app.js';
import prisma from '../../../src/config/prisma.js';
import { ERROR_CODES } from '../../../src/constants/error-codes.js';
import {
  checkS3ObjectExists,
  listS3Objects,
  parsePresignedUrl,
  VALID_JPEG_BUFFER,
  VALID_PNG_BUFFER,
} from '../../utils/image-helpers.js';
import {
  createAndLoginChild,
  createAndLoginResponsible,
} from '../../utils/test-helpers.js';

let sequence = 0;

function unique(label: string) {
  sequence += 1;

  return `tc-${label}-${sequence}`;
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

function submitCompletionPath(familyId: string, taskId: string) {
  return `/family/${familyId}/tasks/${taskId}/completions`;
}

function completionsPath(familyId: string) {
  return `/family/${familyId}/completions`;
}

function completionPath(familyId: string, completionId: string) {
  return `/family/${familyId}/completions/${completionId}`;
}

async function setupFamily(name = 'Família Aprovações') {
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

async function addExistingChildToFamily(
  adminToken: string,
  familyId: string,
  username: string,
) {
  await request(app)
    .post(`/family/${familyId}/children`)
    .set('Authorization', bearer(adminToken))
    .send({ username });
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
      points: 20,
      requiredProof: false,
      ...overrides,
    });
}

function submitCompletion(token: string, familyId: string, taskId: string) {
  return request(app)
    .post(submitCompletionPath(familyId, taskId))
    .set('Authorization', bearer(token));
}

function submitCompletionWithProof(
  token: string,
  familyId: string,
  taskId: string,
  buffer: Buffer = VALID_PNG_BUFFER,
  contentType = 'image/png',
  filename = 'prova.png',
) {
  return request(app)
    .post(submitCompletionPath(familyId, taskId))
    .set('Authorization', bearer(token))
    .attach('proof', buffer, { filename, contentType });
}

function approveCompletion(
  token: string,
  familyId: string,
  completionId: string,
) {
  return request(app)
    .patch(`${completionPath(familyId, completionId)}/approve`)
    .set('Authorization', bearer(token));
}

function rejectCompletion(
  token: string,
  familyId: string,
  completionId: string,
  body?: Record<string, unknown>,
) {
  const req = request(app)
    .patch(`${completionPath(familyId, completionId)}/reject`)
    .set('Authorization', bearer(token));

  return body !== undefined ? req.send(body) : req;
}

function cancelCompletion(
  token: string,
  familyId: string,
  completionId: string,
) {
  return request(app)
    .delete(completionPath(familyId, completionId))
    .set('Authorization', bearer(token));
}

async function countProofFilesInS3() {
  return (await listS3Objects('tasks/proofs')).length;
}

async function findStoredProof(completionId: string) {
  const completion = await prisma.taskCompletion.findUnique({
    where: { id: completionId },
    select: { proof: { select: { id: true, storageKey: true } } },
  });

  return completion?.proof ?? null;
}

async function getChildPoints(familyId: string, childId: string) {
  const link = await prisma.familyChild.findUnique({
    where: { familyId_childId: { familyId, childId } },
    select: { points: true },
  });

  return link?.points ?? null;
}

describe('TaskCompletion (Fluxo de aprovação de atividades)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Envio de atividade (criança)', () => {
    it('deve enviar tarefa ABERTA sem prova (requiredProof=false) e mudar status para EM_ANALISE', async () => {
      const { admin, familyId } = await setupFamily();
      const child = await addChild(admin.token, familyId);
      const task = await createTask(admin.token, familyId, {
        requiredProof: false,
      });
      const taskId = task.body.data.id as string;

      const response = await submitCompletion(child.token, familyId, taskId);

      expect(response.status).toBe(201);
      expect(response.body.code).toBe('CREATED');
      expect(response.body.data).toMatchObject({
        taskId,
        childId: child.childUser.id,
        status: 'EM_ANALISE',
        reviewedById: null,
        reviewedAt: null,
        rejectionReason: null,
        proofUrl: null,
        reviewedBy: null,
        task: {
          id: taskId,
          status: 'EM_ANALISE',
        },
        child: {
          id: child.childUser.id,
          username: child.username,
        },
      });
      expect(response.body.data.completedAt).toBeDefined();

      const updatedTask = await prisma.task.findUnique({
        where: { id: taskId },
      });

      expect(updatedTask?.status).toBe('EM_ANALISE');
    });

    it('deve enviar tarefa com foto de prova quando requiredProof=true e salvar o arquivo', async () => {
      const { admin, familyId } = await setupFamily();
      const child = await addChild(admin.token, familyId);
      const task = await createTask(admin.token, familyId, {
        requiredProof: true,
      });
      const taskId = task.body.data.id as string;

      const response = await submitCompletionWithProof(
        child.token,
        familyId,
        taskId,
        VALID_JPEG_BUFFER,
        'image/jpeg',
        'prova.jpg',
      );

      expect(response.status).toBe(201);
      expect(typeof response.body.data.proofUrl).toBe('string');
      expect(parsePresignedUrl(response.body.data.proofUrl).hasSignature).toBe(
        true,
      );

      const stored = await findStoredProof(response.body.data.id as string);

      expect(stored).not.toBeNull();
      expect(stored!.storageKey.startsWith('tasks/proofs/')).toBe(true);
      expect(await checkS3ObjectExists(stored!.storageKey)).toBe(true);
    });

    it('deve rejeitar envio sem foto quando requiredProof=true', async () => {
      const { admin, familyId } = await setupFamily();
      const child = await addChild(admin.token, familyId);
      const task = await createTask(admin.token, familyId, {
        requiredProof: true,
      });
      const taskId = task.body.data.id as string;

      const response = await submitCompletion(child.token, familyId, taskId);

      expect(response.status).toBe(400);
      expect(response.body.code).toBe(ERROR_CODES.TASK_PROOF_REQUIRED);

      const currentTask = await prisma.task.findUnique({
        where: { id: taskId },
      });

      expect(currentTask?.status).toBe('ABERTA');
    });

    it('deve rejeitar envio com foto quando requiredProof=false sem salvar o arquivo', async () => {
      const { admin, familyId } = await setupFamily();
      const child = await addChild(admin.token, familyId);
      const task = await createTask(admin.token, familyId, {
        requiredProof: false,
      });
      const taskId = task.body.data.id as string;
      const filesBefore = await prisma.file.count();
      const s3Before = await countProofFilesInS3();

      const response = await submitCompletionWithProof(
        child.token,
        familyId,
        taskId,
      );

      expect(response.status).toBe(400);
      expect(response.body.code).toBe(ERROR_CODES.TASK_PROOF_NOT_ALLOWED);
      expect(await prisma.file.count()).toBe(filesBefore);
      expect(await countProofFilesInS3()).toBe(s3Before);
    });

    it('deve bloquear envio quando a tarefa está EM_ANALISE (inclusive para outra criança)', async () => {
      const { admin, familyId } = await setupFamily();
      const child1 = await addChild(admin.token, familyId);
      const child2 = await addChild(admin.token, familyId);
      const task = await createTask(admin.token, familyId);
      const taskId = task.body.data.id as string;

      const first = await submitCompletion(child1.token, familyId, taskId);

      expect(first.status).toBe(201);

      const second = await submitCompletion(child2.token, familyId, taskId);

      expect(second.status).toBe(409);
      expect(second.body.code).toBe(ERROR_CODES.TASK_NOT_OPEN);
    });

    it('deve bloquear envio quando a tarefa está FECHADA', async () => {
      const { admin, familyId } = await setupFamily();
      const child1 = await addChild(admin.token, familyId);
      const child2 = await addChild(admin.token, familyId);
      const task = await createTask(admin.token, familyId);
      const taskId = task.body.data.id as string;

      const submitted = await submitCompletion(child1.token, familyId, taskId);

      await approveCompletion(
        admin.token,
        familyId,
        submitted.body.data.id as string,
      );

      const second = await submitCompletion(child2.token, familyId, taskId);

      expect(second.status).toBe(409);
      expect(second.body.code).toBe(ERROR_CODES.TASK_NOT_OPEN);
    });

    it('deve bloquear envio de tarefa vencida (dueDate no passado)', async () => {
      const { admin, familyId } = await setupFamily();
      const child = await addChild(admin.token, familyId);
      const task = await createTask(admin.token, familyId);
      const taskId = task.body.data.id as string;

      await prisma.task.update({
        where: { id: taskId },
        data: { dueDate: new Date(Date.now() - 60_000) },
      });

      const response = await submitCompletion(child.token, familyId, taskId);

      expect(response.status).toBe(409);
      expect(response.body.code).toBe(ERROR_CODES.TASK_EXPIRED);
    });

    it('deve impedir envio por criança de outra família ou sem vínculo', async () => {
      const familyA = await setupFamily('Família A');
      const familyB = await setupFamily('Família B');
      const childB = await addChild(familyB.admin.token, familyB.familyId);
      const outsiderChild = await createAndLoginChild(app, unique('outsider'));
      const taskA = await createTask(familyA.admin.token, familyA.familyId);
      const taskIdA = taskA.body.data.id as string;

      const resFromB = await submitCompletion(
        childB.token,
        familyA.familyId,
        taskIdA,
      );
      const resOutsider = await submitCompletion(
        outsiderChild.token,
        familyA.familyId,
        taskIdA,
      );

      expect(resFromB.status).toBe(404);
      expect(resOutsider.status).toBe(404);
    });

    it('deve impedir responsável de enviar completion', async () => {
      const { admin, familyId } = await setupFamily();
      const task = await createTask(admin.token, familyId);

      const response = await submitCompletion(
        admin.token,
        familyId,
        task.body.data.id as string,
      );

      expect(response.status).toBe(403);
    });

    it('deve permitir apenas um envio em corrida concorrente de duas crianças', async () => {
      const { admin, familyId } = await setupFamily();
      const child1 = await addChild(admin.token, familyId);
      const child2 = await addChild(admin.token, familyId);
      const task = await createTask(admin.token, familyId);
      const taskId = task.body.data.id as string;

      const [res1, res2] = await Promise.all([
        submitCompletion(child1.token, familyId, taskId),
        submitCompletion(child2.token, familyId, taskId),
      ]);

      const statuses = [res1.status, res2.status].sort((a, b) => a - b);

      expect(statuses).toEqual([201, 409]);

      const completionsCount = await prisma.taskCompletion.count({
        where: { taskId },
      });

      expect(completionsCount).toBe(1);
    });
  });

  describe('Revisão de atividade (responsável)', () => {
    it('deve aprovar completion, fechar task e somar pontos apenas na família correta', async () => {
      const familyA = await setupFamily('Família A');
      const familyB = await setupFamily('Família B');
      const child = await addChild(familyA.admin.token, familyA.familyId);

      await addExistingChildToFamily(
        familyB.admin.token,
        familyB.familyId,
        child.username,
      );

      const task = await createTask(familyA.admin.token, familyA.familyId, {
        points: 35,
      });
      const taskId = task.body.data.id as string;

      const submitted = await submitCompletion(
        child.token,
        familyA.familyId,
        taskId,
      );
      const completionId = submitted.body.data.id as string;

      const response = await approveCompletion(
        familyA.admin.token,
        familyA.familyId,
        completionId,
      );

      expect(response.status).toBe(200);
      expect(response.body.code).toBe('APPROVED');
      expect(response.body.data).toMatchObject({
        id: completionId,
        status: 'APROVADA',
        reviewedById: familyA.admin.user.id,
        rejectionReason: null,
        task: {
          id: taskId,
          status: 'FECHADA',
        },
        reviewedBy: {
          id: familyA.admin.user.id,
        },
      });
      expect(response.body.data.reviewedAt).not.toBeNull();

      expect(
        await getChildPoints(familyA.familyId, child.childUser.id as string),
      ).toBe(35);
      expect(
        await getChildPoints(familyB.familyId, child.childUser.id as string),
      ).toBe(0);
    });

    it('deve permitir aprovação por responsável comum (não-criador)', async () => {
      const { admin, familyId, inviteCode } = await setupFamily();
      const member = await addMember(inviteCode);
      const child = await addChild(admin.token, familyId);
      const task = await createTask(admin.token, familyId, { points: 15 });

      const submitted = await submitCompletion(
        child.token,
        familyId,
        task.body.data.id as string,
      );

      const response = await approveCompletion(
        member.token,
        familyId,
        submitted.body.data.id as string,
      );

      expect(response.status).toBe(200);
      expect(response.body.data.status).toBe('APROVADA');
      expect(response.body.data.reviewedById).toBe(member.user.id);
      expect(await getChildPoints(familyId, child.childUser.id as string)).toBe(
        15,
      );
    });

    it('deve recusar aprovação e não alterar nada se a criança não pertencer mais à família', async () => {
      const { admin, familyId } = await setupFamily();
      const child = await addChild(admin.token, familyId);
      const task = await createTask(admin.token, familyId, { points: 25 });
      const taskId = task.body.data.id as string;

      const submitted = await submitCompletion(child.token, familyId, taskId);
      const completionId = submitted.body.data.id as string;

      await request(app)
        .delete(`/family/${familyId}/children/${child.childUser.id}`)
        .set('Authorization', bearer(admin.token));

      const response = await approveCompletion(
        admin.token,
        familyId,
        completionId,
      );

      expect(response.status).toBe(409);
      expect(response.body.code).toBe(ERROR_CODES.CHILD_NOT_IN_FAMILY);

      const currentCompletion = await prisma.taskCompletion.findUnique({
        where: { id: completionId },
      });
      const currentTask = await prisma.task.findUnique({
        where: { id: taskId },
      });

      expect(currentCompletion?.status).toBe('EM_ANALISE');
      expect(currentTask?.status).toBe('EM_ANALISE');
    });

    it('deve recusar com e sem rejectionReason, reabrir task sem creditar pontos e permitir reenvio preservando histórico', async () => {
      const { admin, familyId } = await setupFamily();
      const child = await addChild(admin.token, familyId);
      const task = await createTask(admin.token, familyId, { points: 30 });
      const taskId = task.body.data.id as string;

      const firstSubmit = await submitCompletion(child.token, familyId, taskId);
      const firstId = firstSubmit.body.data.id as string;

      const firstReject = await rejectCompletion(
        admin.token,
        familyId,
        firstId,
        { rejectionReason: 'Faltou organizar a escrivaninha.' },
      );

      expect(firstReject.status).toBe(200);
      expect(firstReject.body.code).toBe('REJECTED');
      expect(firstReject.body.data).toMatchObject({
        id: firstId,
        status: 'RECUSADA',
        reviewedById: admin.user.id,
        rejectionReason: 'Faltou organizar a escrivaninha.',
        task: { id: taskId, status: 'ABERTA' },
      });
      expect(firstReject.body.data.reviewedAt).not.toBeNull();
      expect(await getChildPoints(familyId, child.childUser.id as string)).toBe(
        0,
      );

      const secondSubmit = await submitCompletion(
        child.token,
        familyId,
        taskId,
      );
      const secondId = secondSubmit.body.data.id as string;

      expect(secondSubmit.status).toBe(201);
      expect(secondId).not.toBe(firstId);

      const secondReject = await rejectCompletion(
        admin.token,
        familyId,
        secondId,
      );

      expect(secondReject.status).toBe(200);
      expect(secondReject.body.data.status).toBe('RECUSADA');
      expect(secondReject.body.data.rejectionReason).toBeNull();

      const oldCompletion = await prisma.taskCompletion.findUnique({
        where: { id: firstId },
      });

      expect(oldCompletion?.status).toBe('RECUSADA');
      expect(await prisma.taskCompletion.count({ where: { taskId } })).toBe(2);
    });

    it('deve retornar conflito ao revisar completion que não está EM_ANALISE', async () => {
      const { admin, familyId } = await setupFamily();
      const child = await addChild(admin.token, familyId);
      const task = await createTask(admin.token, familyId);

      const submitted = await submitCompletion(
        child.token,
        familyId,
        task.body.data.id as string,
      );
      const completionId = submitted.body.data.id as string;

      await approveCompletion(admin.token, familyId, completionId);

      const approveAgain = await approveCompletion(
        admin.token,
        familyId,
        completionId,
      );
      const rejectAfterApprove = await rejectCompletion(
        admin.token,
        familyId,
        completionId,
        { rejectionReason: 'Tarde demais' },
      );

      expect(approveAgain.status).toBe(409);
      expect(approveAgain.body.code).toBe(
        ERROR_CODES.TASK_COMPLETION_NOT_IN_REVIEW,
      );
      expect(rejectAfterApprove.status).toBe(409);
      expect(rejectAfterApprove.body.code).toBe(
        ERROR_CODES.TASK_COMPLETION_NOT_IN_REVIEW,
      );
    });

    it('deve permitir aprovar ou recusar após o dueDate se o envio foi feito antes do prazo', async () => {
      const { admin, familyId } = await setupFamily();
      const child = await addChild(admin.token, familyId);

      const task1 = await createTask(admin.token, familyId, {
        dueDate: new Date(Date.now() + 60_000).toISOString(),
        points: 10,
      });
      const task2 = await createTask(admin.token, familyId, {
        dueDate: new Date(Date.now() + 60_000).toISOString(),
        points: 10,
      });

      const sub1 = await submitCompletion(
        child.token,
        familyId,
        task1.body.data.id as string,
      );
      const sub2 = await submitCompletion(
        child.token,
        familyId,
        task2.body.data.id as string,
      );

      const past = new Date(Date.now() - 60_000);

      await prisma.task.updateMany({
        where: { id: { in: [task1.body.data.id, task2.body.data.id] } },
        data: { dueDate: past },
      });

      const approved = await approveCompletion(
        admin.token,
        familyId,
        sub1.body.data.id as string,
      );
      const rejected = await rejectCompletion(
        admin.token,
        familyId,
        sub2.body.data.id as string,
        { rejectionReason: 'Incompleta' },
      );

      expect(approved.status).toBe(200);
      expect(rejected.status).toBe(200);

      const resubmitExpired = await submitCompletion(
        child.token,
        familyId,
        task2.body.data.id as string,
      );

      expect(resubmitExpired.status).toBe(409);
      expect(resubmitExpired.body.code).toBe(ERROR_CODES.TASK_EXPIRED);
    });

    it('deve impedir revisão por responsável de outra família ou por criança', async () => {
      const familyA = await setupFamily('Família A');
      const familyB = await setupFamily('Família B');
      const childA = await addChild(familyA.admin.token, familyA.familyId);
      const taskA = await createTask(familyA.admin.token, familyA.familyId);

      const submitted = await submitCompletion(
        childA.token,
        familyA.familyId,
        taskA.body.data.id as string,
      );
      const completionId = submitted.body.data.id as string;

      const outsiderApprove = await approveCompletion(
        familyB.admin.token,
        familyA.familyId,
        completionId,
      );
      const crossFamilyApprove = await approveCompletion(
        familyB.admin.token,
        familyB.familyId,
        completionId,
      );
      const childApprove = await approveCompletion(
        childA.token,
        familyA.familyId,
        completionId,
      );
      const childReject = await rejectCompletion(
        childA.token,
        familyA.familyId,
        completionId,
      );

      expect(outsiderApprove.status).toBe(403);
      expect(crossFamilyApprove.status).toBe(404);
      expect(childApprove.status).toBe(403);
      expect(childReject.status).toBe(403);
    });
  });

  describe('Cancelamento de envio (criança)', () => {
    it('deve cancelar própria completion EM_ANALISE, reabrir task e remover arquivo de prova', async () => {
      const { admin, familyId } = await setupFamily();
      const child = await addChild(admin.token, familyId);
      const task = await createTask(admin.token, familyId, {
        requiredProof: true,
      });
      const taskId = task.body.data.id as string;

      const submitted = await submitCompletionWithProof(
        child.token,
        familyId,
        taskId,
      );
      const completionId = submitted.body.data.id as string;
      const storedProof = await findStoredProof(completionId);

      expect(storedProof).not.toBeNull();
      expect(await checkS3ObjectExists(storedProof!.storageKey)).toBe(true);

      const response = await cancelCompletion(
        child.token,
        familyId,
        completionId,
      );

      expect(response.status).toBe(200);
      expect(response.body.code).toBe('DELETED');

      expect(
        await prisma.taskCompletion.findUnique({ where: { id: completionId } }),
      ).toBeNull();
      expect(
        (await prisma.task.findUnique({ where: { id: taskId } }))?.status,
      ).toBe('ABERTA');
      expect(
        await prisma.file.findUnique({ where: { id: storedProof!.id } }),
      ).toBeNull();
      expect(await checkS3ObjectExists(storedProof!.storageKey)).toBe(false);
    });

    it('deve impedir que outra criança cancele o envio', async () => {
      const { admin, familyId } = await setupFamily();
      const child1 = await addChild(admin.token, familyId);
      const child2 = await addChild(admin.token, familyId);
      const task = await createTask(admin.token, familyId);

      const submitted = await submitCompletion(
        child1.token,
        familyId,
        task.body.data.id as string,
      );

      const response = await cancelCompletion(
        child2.token,
        familyId,
        submitted.body.data.id as string,
      );

      expect(response.status).toBe(403);
      expect(response.body.code).toBe(ERROR_CODES.TASK_COMPLETION_NOT_OWNER);
    });

    it('deve retornar conflito ao tentar cancelar completion APROVADA ou RECUSADA', async () => {
      const { admin, familyId } = await setupFamily();
      const child = await addChild(admin.token, familyId);
      const task1 = await createTask(admin.token, familyId);
      const task2 = await createTask(admin.token, familyId);

      const sub1 = await submitCompletion(
        child.token,
        familyId,
        task1.body.data.id as string,
      );
      const sub2 = await submitCompletion(
        child.token,
        familyId,
        task2.body.data.id as string,
      );

      await approveCompletion(
        admin.token,
        familyId,
        sub1.body.data.id as string,
      );
      await rejectCompletion(
        admin.token,
        familyId,
        sub2.body.data.id as string,
      );

      const cancelApproved = await cancelCompletion(
        child.token,
        familyId,
        sub1.body.data.id as string,
      );
      const cancelRejected = await cancelCompletion(
        child.token,
        familyId,
        sub2.body.data.id as string,
      );

      expect(cancelApproved.status).toBe(409);
      expect(cancelApproved.body.code).toBe(
        ERROR_CODES.TASK_COMPLETION_NOT_IN_REVIEW,
      );
      expect(cancelRejected.status).toBe(409);
      expect(cancelRejected.body.code).toBe(
        ERROR_CODES.TASK_COMPLETION_NOT_IN_REVIEW,
      );
    });

    it('deve retornar 404 para completion inexistente ou de outra família', async () => {
      const familyA = await setupFamily('Família A');
      const familyB = await setupFamily('Família B');
      const childA = await addChild(familyA.admin.token, familyA.familyId);
      const childB = await addChild(familyB.admin.token, familyB.familyId);
      const taskB = await createTask(familyB.admin.token, familyB.familyId);
      const subB = await submitCompletion(
        childB.token,
        familyB.familyId,
        taskB.body.data.id as string,
      );

      const notFound = await cancelCompletion(
        childA.token,
        familyA.familyId,
        randomUUID(),
      );
      const otherFamily = await cancelCompletion(
        childA.token,
        familyA.familyId,
        subB.body.data.id as string,
      );

      expect(notFound.status).toBe(404);
      expect(otherFamily.status).toBe(404);
    });
  });

  describe('Listagens de tasks e completions', () => {
    it('deve listar apenas tasks ABERTA por padrão para criança e suportar filtros status/category', async () => {
      const { admin, familyId } = await setupFamily();
      const child = await addChild(admin.token, familyId);

      const openReading = await createTask(admin.token, familyId, {
        title: 'Ler livro',
        category: 'LEITURA',
      });
      const openCleaning = await createTask(admin.token, familyId, {
        title: 'Arrumar cama',
        category: 'LIMPEZA',
      });
      const inReviewTask = await createTask(admin.token, familyId, {
        title: 'Estudar matemática',
        category: 'ESTUDO',
      });
      const closedTask = await createTask(admin.token, familyId, {
        title: 'Dar comida ao pet',
        category: 'PET',
      });

      await submitCompletion(
        child.token,
        familyId,
        inReviewTask.body.data.id as string,
      );

      const closedSub = await submitCompletion(
        child.token,
        familyId,
        closedTask.body.data.id as string,
      );

      await approveCompletion(
        admin.token,
        familyId,
        closedSub.body.data.id as string,
      );

      const childDefault = await request(app)
        .get(tasksPath(familyId))
        .set('Authorization', bearer(child.token));

      expect(childDefault.status).toBe(200);
      expect(
        childDefault.body.data.map((t: { id: string }) => t.id).sort(),
      ).toEqual([openReading.body.data.id, openCleaning.body.data.id].sort());

      const childByCategory = await request(app)
        .get(tasksPath(familyId))
        .query({ category: 'LEITURA' })
        .set('Authorization', bearer(child.token));

      expect(childByCategory.status).toBe(200);
      expect(
        childByCategory.body.data.map((t: { id: string }) => t.id),
      ).toEqual([openReading.body.data.id]);

      const childInReview = await request(app)
        .get(tasksPath(familyId))
        .query({ status: 'EM_ANALISE' })
        .set('Authorization', bearer(child.token));

      expect(childInReview.status).toBe(200);
      expect(childInReview.body.data.map((t: { id: string }) => t.id)).toEqual([
        inReviewTask.body.data.id,
      ]);

      const responsibleDefault = await request(app)
        .get(tasksPath(familyId))
        .set('Authorization', bearer(admin.token));

      expect(responsibleDefault.status).toBe(200);
      expect(responsibleDefault.body.data).toHaveLength(4);
    });

    it('deve listar apenas as próprias completions para criança e todas com filtros para responsável, isolando famílias', async () => {
      const familyA = await setupFamily('Família A');
      const familyB = await setupFamily('Família B');

      const child1 = await addChild(familyA.admin.token, familyA.familyId);
      const child2 = await addChild(familyA.admin.token, familyA.familyId);
      const childB = await addChild(familyB.admin.token, familyB.familyId);

      const task1 = await createTask(familyA.admin.token, familyA.familyId);
      const task2 = await createTask(familyA.admin.token, familyA.familyId);
      const taskB = await createTask(familyB.admin.token, familyB.familyId);

      const sub1 = await submitCompletion(
        child1.token,
        familyA.familyId,
        task1.body.data.id as string,
      );

      await rejectCompletion(
        familyA.admin.token,
        familyA.familyId,
        sub1.body.data.id as string,
      );

      const sub2 = await submitCompletion(
        child1.token,
        familyA.familyId,
        task1.body.data.id as string,
      );
      const sub3 = await submitCompletion(
        child2.token,
        familyA.familyId,
        task2.body.data.id as string,
      );

      await approveCompletion(
        familyA.admin.token,
        familyA.familyId,
        sub3.body.data.id as string,
      );

      await submitCompletion(
        childB.token,
        familyB.familyId,
        taskB.body.data.id as string,
      );

      const child1List = await request(app)
        .get(completionsPath(familyA.familyId))
        .set('Authorization', bearer(child1.token));

      expect(child1List.status).toBe(200);
      expect(child1List.body.data.map((c: { id: string }) => c.id)).toEqual([
        sub2.body.data.id,
        sub1.body.data.id,
      ]);

      const child1Rejected = await request(app)
        .get(completionsPath(familyA.familyId))
        .query({ status: 'RECUSADA' })
        .set('Authorization', bearer(child1.token));

      expect(child1Rejected.status).toBe(200);
      expect(child1Rejected.body.data.map((c: { id: string }) => c.id)).toEqual(
        [sub1.body.data.id],
      );

      const respAll = await request(app)
        .get(completionsPath(familyA.familyId))
        .set('Authorization', bearer(familyA.admin.token));

      expect(respAll.status).toBe(200);
      expect(respAll.body.data).toHaveLength(3);

      const respByChild = await request(app)
        .get(completionsPath(familyA.familyId))
        .query({ childId: child2.childUser.id })
        .set('Authorization', bearer(familyA.admin.token));

      expect(respByChild.status).toBe(200);
      expect(respByChild.body.data.map((c: { id: string }) => c.id)).toEqual([
        sub3.body.data.id,
      ]);

      const respByTask = await request(app)
        .get(completionsPath(familyA.familyId))
        .query({ taskId: task1.body.data.id })
        .set('Authorization', bearer(familyA.admin.token));

      expect(respByTask.status).toBe(200);
      expect(respByTask.body.data).toHaveLength(2);

      const respByStatus = await request(app)
        .get(completionsPath(familyA.familyId))
        .query({ status: 'APROVADA' })
        .set('Authorization', bearer(familyA.admin.token));

      expect(respByStatus.status).toBe(200);
      expect(respByStatus.body.data.map((c: { id: string }) => c.id)).toEqual([
        sub3.body.data.id,
      ]);
    });
  });

  describe('Edição e exclusão de task conforme status', () => {
    it('deve bloquear edição e exclusão quando a task está EM_ANALISE', async () => {
      const { admin, familyId } = await setupFamily();
      const child = await addChild(admin.token, familyId);
      const task = await createTask(admin.token, familyId);
      const taskId = task.body.data.id as string;

      await submitCompletion(child.token, familyId, taskId);

      const editRes = await request(app)
        .patch(taskPath(familyId, taskId))
        .set('Authorization', bearer(admin.token))
        .send({ title: 'Tentativa de edição' });

      const deleteRes = await request(app)
        .delete(taskPath(familyId, taskId))
        .set('Authorization', bearer(admin.token));

      expect(editRes.status).toBe(409);
      expect(editRes.body.code).toBe(ERROR_CODES.TASK_IN_REVIEW_NOT_EDITABLE);
      expect(deleteRes.status).toBe(409);
      expect(deleteRes.body.code).toBe(
        ERROR_CODES.TASK_IN_REVIEW_NOT_DELETABLE,
      );
    });

    it('deve bloquear edição de task FECHADA, mas permitir exclusão preservando o histórico de conclusões com snapshots', async () => {
      const { admin, familyId } = await setupFamily();
      const child = await addChild(admin.token, familyId);
      const task = await createTask(admin.token, familyId, {
        requiredProof: true,
      });
      const taskId = task.body.data.id as string;

      const submitted = await submitCompletionWithProof(
        child.token,
        familyId,
        taskId,
      );
      const completionId = submitted.body.data.id as string;
      const storedProof = await findStoredProof(completionId);

      await approveCompletion(admin.token, familyId, completionId);

      const editRes = await request(app)
        .patch(taskPath(familyId, taskId))
        .set('Authorization', bearer(admin.token))
        .send({ title: 'Não pode editar' });

      expect(editRes.status).toBe(409);
      expect(editRes.body.code).toBe(ERROR_CODES.TASK_CLOSED_NOT_EDITABLE);

      const deleteRes = await request(app)
        .delete(taskPath(familyId, taskId))
        .set('Authorization', bearer(admin.token));

      expect(deleteRes.status).toBe(200);
      expect(
        await prisma.task.findUnique({ where: { id: taskId } }),
      ).toBeNull();

      const preserved = await prisma.taskCompletion.findUnique({
        where: { id: completionId },
      });
      expect(preserved).not.toBeNull();
      expect(preserved?.taskId).toBeNull();
      expect(preserved?.taskTitle).toBe('Arrumar o quarto');
      expect(preserved?.taskPoints).toBe(20);
      expect(preserved?.taskCategory).toBe('ORGANIZACAO');
      expect(
        await prisma.file.findUnique({ where: { id: storedProof!.id } }),
      ).not.toBeNull();
      expect(await checkS3ObjectExists(storedProof!.storageKey)).toBe(true);
    });

    it('deve permitir edição e exclusão normalmente quando a task está ABERTA', async () => {
      const { admin, familyId } = await setupFamily();
      const task = await createTask(admin.token, familyId);
      const taskId = task.body.data.id as string;

      const editRes = await request(app)
        .patch(taskPath(familyId, taskId))
        .set('Authorization', bearer(admin.token))
        .send({ title: 'Atualizada aberta' });

      expect(editRes.status).toBe(200);
      expect(editRes.body.data.title).toBe('Atualizada aberta');

      const deleteRes = await request(app)
        .delete(taskPath(familyId, taskId))
        .set('Authorization', bearer(admin.token));

      expect(deleteRes.status).toBe(200);
    });
  });

  describe('Reabertura de tarefa concluída (POST /family/:familyId/tasks/:taskId/reopen)', () => {
    const reopenPath = (familyId: string, taskId: string) =>
      `${taskPath(familyId, taskId)}/reopen`;

    it('deve reabrir tarefa FECHADA preservando histórico, snapshots e pontos, e permitir nova conclusão independente', async () => {
      const { admin, familyId } = await setupFamily();
      const child = await addChild(admin.token, familyId);
      const task = await createTask(admin.token, familyId, {
        title: 'Arrumar a cama',
        points: 25,
      });
      const taskId = task.body.data.id as string;

      const firstSubmit = await submitCompletion(child.token, familyId, taskId);
      const firstCompletionId = firstSubmit.body.data.id as string;
      await approveCompletion(admin.token, familyId, firstCompletionId);

      const pointsAfterFirst = await getChildPoints(
        familyId,
        child.childUser.id,
      );
      expect(pointsAfterFirst).toBe(25);

      const reopenRes = await request(app)
        .post(reopenPath(familyId, taskId))
        .set('Authorization', bearer(admin.token));

      expect(reopenRes.status).toBe(200);
      expect(reopenRes.body.data.status).toBe('ABERTA');

      // Pontos já creditados permanecem intactos
      expect(await getChildPoints(familyId, child.childUser.id)).toBe(25);

      // Editar título e pontos da tarefa reaberta NÃO altera o snapshot da conclusão antiga
      await request(app)
        .patch(taskPath(familyId, taskId))
        .set('Authorization', bearer(admin.token))
        .send({ title: 'Arrumar a cama (v2)', points: 40 });

      const secondSubmit = await submitCompletion(
        child.token,
        familyId,
        taskId,
      );
      expect(secondSubmit.status).toBe(201);
      const secondCompletionId = secondSubmit.body.data.id as string;
      expect(secondCompletionId).not.toBe(firstCompletionId);

      await approveCompletion(admin.token, familyId, secondCompletionId);
      expect(await getChildPoints(familyId, child.childUser.id)).toBe(65);

      const listRes = await request(app)
        .get(`/family/${familyId}/completions`)
        .set('Authorization', bearer(admin.token));
      expect(listRes.status).toBe(200);
      const firstInList = listRes.body.data.find(
        (c: { id: string }) => c.id === firstCompletionId,
      );
      const secondInList = listRes.body.data.find(
        (c: { id: string }) => c.id === secondCompletionId,
      );

      expect(firstInList.taskTitle).toBe('Arrumar a cama');
      expect(firstInList.taskPoints).toBe(25);
      expect(secondInList.taskTitle).toBe('Arrumar a cama (v2)');
      expect(secondInList.taskPoints).toBe(40);
    });

    it('deve impedir reabertura de tarefa ABERTA ou EM_ANALISE com 409', async () => {
      const { admin, familyId } = await setupFamily();
      const child = await addChild(admin.token, familyId);
      const task = await createTask(admin.token, familyId);
      const taskId = task.body.data.id as string;

      const openReopen = await request(app)
        .post(reopenPath(familyId, taskId))
        .set('Authorization', bearer(admin.token));
      expect(openReopen.status).toBe(409);
      expect(openReopen.body.code).toBe(ERROR_CODES.TASK_NOT_CLOSED);

      await submitCompletion(child.token, familyId, taskId);

      const inReviewReopen = await request(app)
        .post(reopenPath(familyId, taskId))
        .set('Authorization', bearer(admin.token));
      expect(inReviewReopen.status).toBe(409);
      expect(inReviewReopen.body.code).toBe(ERROR_CODES.TASK_NOT_CLOSED);
    });

    it('deve impedir dupla reabertura concorrente (1 sucesso e 1 conflito 409)', async () => {
      const { admin, familyId } = await setupFamily();
      const child = await addChild(admin.token, familyId);
      const task = await createTask(admin.token, familyId);
      const taskId = task.body.data.id as string;

      const sub = await submitCompletion(child.token, familyId, taskId);
      await approveCompletion(admin.token, familyId, sub.body.data.id);

      const [r1, r2] = await Promise.all([
        request(app)
          .post(reopenPath(familyId, taskId))
          .set('Authorization', bearer(admin.token)),
        request(app)
          .post(reopenPath(familyId, taskId))
          .set('Authorization', bearer(admin.token)),
      ]);

      expect([r1.status, r2.status].sort()).toEqual([200, 409]);
    });

    it('deve bloquear criança (403), responsável de fora (403) e tarefa de outra família (404)', async () => {
      const familyA = await setupFamily('Família A');
      const familyB = await setupFamily('Família B');
      const childA = await addChild(familyA.admin.token, familyA.familyId);
      const taskA = await createTask(familyA.admin.token, familyA.familyId);
      const taskAId = taskA.body.data.id as string;

      const sub = await submitCompletion(
        childA.token,
        familyA.familyId,
        taskAId,
      );
      await approveCompletion(
        familyA.admin.token,
        familyA.familyId,
        sub.body.data.id,
      );

      const childRes = await request(app)
        .post(reopenPath(familyA.familyId, taskAId))
        .set('Authorization', bearer(childA.token));
      expect(childRes.status).toBe(403);

      const outsiderRes = await request(app)
        .post(reopenPath(familyA.familyId, taskAId))
        .set('Authorization', bearer(familyB.admin.token));
      expect(outsiderRes.status).toBe(403);

      const crossFamilyRes = await request(app)
        .post(reopenPath(familyB.familyId, taskAId))
        .set('Authorization', bearer(familyB.admin.token));
      expect(crossFamilyRes.status).toBe(404);
    });
  });
});
