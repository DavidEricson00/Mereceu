import 'dotenv/config';

import bcrypt from 'bcrypt';

import prisma from '../../src/config/prisma.js';
import { BCRYPT_SALT_ROUNDS } from '../../src/constants/security.js';
import { STORAGE_FOLDERS } from '../../src/constants/storage.js';
import {
  FamilyRole,
  RewardRedemptionStatus,
  RewardType,
  TaskCategory,
  TaskCompletionStatus,
  TaskStatus,
} from '../../src/generated/prisma/client.js';

import {
  daysFromNow,
  hoursAgo,
  SEED_IDS,
  SEED_PASSWORD_PLAIN,
} from './data.js';
import { seedImageFile } from './storage.js';

async function main() {
  console.log('Iniciando seed do Mereceu...');

  const passwordHash = await bcrypt.hash(
    SEED_PASSWORD_PLAIN,
    BCRYPT_SALT_ROUNDS,
  );

  // 1. Upload e registro das imagens locais no S3 / LocalStack
  const [
    anaPhotoId,
    carlosPhotoId,
    lucasPhotoId,
    sofiaPhotoId,
    taskQuartoImageId,
    taskLeituraImageId,
    taskPetImageId,
    proofQuartoFileId,
    rewardCinemaImageId,
    rewardSorveteImageId,
    rewardVideogameImageId,
  ] = await Promise.all([
    seedImageFile('responsible-ana.jpg', STORAGE_FOLDERS.RESPONSIBLE_PHOTOS),
    seedImageFile('responsible-carlos.jpg', STORAGE_FOLDERS.RESPONSIBLE_PHOTOS),
    seedImageFile('child-lucas.jpg', STORAGE_FOLDERS.CHILD_PHOTOS),
    seedImageFile('child-sofia.jpg', STORAGE_FOLDERS.CHILD_PHOTOS),
    seedImageFile('task-quarto.jpg', STORAGE_FOLDERS.TASK_IMAGES),
    seedImageFile('task-leitura.jpg', STORAGE_FOLDERS.TASK_IMAGES),
    seedImageFile('task-pet.jpg', STORAGE_FOLDERS.TASK_IMAGES),
    seedImageFile('proof-quarto.jpg', STORAGE_FOLDERS.TASK_PROOFS),
    seedImageFile('reward-cinema.jpg', STORAGE_FOLDERS.REWARD_IMAGES),
    seedImageFile('reward-sorvete.jpg', STORAGE_FOLDERS.REWARD_IMAGES),
    seedImageFile('reward-videogame.jpg', STORAGE_FOLDERS.REWARD_IMAGES),
  ]);

  // 2. Responsáveis
  const ana = await prisma.responsible.upsert({
    where: { email: 'ana@mereceu.app' },
    create: {
      name: 'Ana Silva',
      email: 'ana@mereceu.app',
      password: passwordHash,
      photoFileId: anaPhotoId,
    },
    update: {
      name: 'Ana Silva',
      password: passwordHash,
      photoFileId: anaPhotoId,
    },
  });

  const carlos = await prisma.responsible.upsert({
    where: { email: 'carlos@mereceu.app' },
    create: {
      name: 'Carlos Silva',
      email: 'carlos@mereceu.app',
      password: passwordHash,
      photoFileId: carlosPhotoId,
    },
    update: {
      name: 'Carlos Silva',
      password: passwordHash,
      photoFileId: carlosPhotoId,
    },
  });

  // 3. Crianças
  const lucas = await prisma.child.upsert({
    where: { username: 'lucas' },
    create: {
      name: 'Lucas Silva',
      username: 'lucas',
      loginCode: 'LUCA2026',
      recoveryEmail: 'ana@mereceu.app',
      photoFileId: lucasPhotoId,
    },
    update: {
      name: 'Lucas Silva',
      loginCode: 'LUCA2026',
      recoveryEmail: 'ana@mereceu.app',
      photoFileId: lucasPhotoId,
    },
  });

  const sofia = await prisma.child.upsert({
    where: { username: 'sofia' },
    create: {
      name: 'Sofia Silva',
      username: 'sofia',
      loginCode: 'SOFI2026',
      recoveryEmail: 'ana@mereceu.app',
      photoFileId: sofiaPhotoId,
    },
    update: {
      name: 'Sofia Silva',
      loginCode: 'SOFI2026',
      recoveryEmail: 'ana@mereceu.app',
      photoFileId: sofiaPhotoId,
    },
  });

  // 4. Famílias
  const familySilva = await prisma.family.upsert({
    where: { id: SEED_IDS.families.silva },
    create: {
      id: SEED_IDS.families.silva,
      name: 'Família Silva',
      inviteCode: 'SILVA1',
    },
    update: {
      name: 'Família Silva',
      inviteCode: 'SILVA1',
    },
  });

  const familyVovo = await prisma.family.upsert({
    where: { id: SEED_IDS.families.vovo },
    create: {
      id: SEED_IDS.families.vovo,
      name: 'Casa da Vovó',
      inviteCode: 'VOVO26',
    },
    update: {
      name: 'Casa da Vovó',
      inviteCode: 'VOVO26',
    },
  });

  // 5. Vínculos de responsáveis
  await prisma.familyResponsible.upsert({
    where: {
      familyId_responsibleId: {
        familyId: familySilva.id,
        responsibleId: ana.id,
      },
    },
    create: {
      familyId: familySilva.id,
      responsibleId: ana.id,
      role: FamilyRole.ADMINISTRADOR,
    },
    update: { role: FamilyRole.ADMINISTRADOR },
  });

  await prisma.familyResponsible.upsert({
    where: {
      familyId_responsibleId: {
        familyId: familySilva.id,
        responsibleId: carlos.id,
      },
    },
    create: {
      familyId: familySilva.id,
      responsibleId: carlos.id,
      role: FamilyRole.RESPONSAVEL,
    },
    update: { role: FamilyRole.RESPONSAVEL },
  });

  await prisma.familyResponsible.upsert({
    where: {
      familyId_responsibleId: {
        familyId: familyVovo.id,
        responsibleId: ana.id,
      },
    },
    create: {
      familyId: familyVovo.id,
      responsibleId: ana.id,
      role: FamilyRole.ADMINISTRADOR,
    },
    update: { role: FamilyRole.ADMINISTRADOR },
  });

  // 6. Vínculos de crianças (com saldos independentes por família)
  await prisma.familyChild.upsert({
    where: {
      familyId_childId: { familyId: familySilva.id, childId: lucas.id },
    },
    create: {
      familyId: familySilva.id,
      childId: lucas.id,
      points: 145,
      leftAt: null,
    },
    update: { points: 145, leftAt: null },
  });

  await prisma.familyChild.upsert({
    where: {
      familyId_childId: { familyId: familySilva.id, childId: sofia.id },
    },
    create: {
      familyId: familySilva.id,
      childId: sofia.id,
      points: 90,
      leftAt: null,
    },
    update: { points: 90, leftAt: null },
  });

  await prisma.familyChild.upsert({
    where: {
      familyId_childId: { familyId: familyVovo.id, childId: lucas.id },
    },
    create: {
      familyId: familyVovo.id,
      childId: lucas.id,
      points: 40,
      leftAt: null,
    },
    update: { points: 40, leftAt: null },
  });

  // 7. Tarefas (cobrindo ABERTA, EM_ANALISE e FECHADA)
  await prisma.task.upsert({
    where: { id: SEED_IDS.tasks.quarto },
    create: {
      id: SEED_IDS.tasks.quarto,
      familyId: familySilva.id,
      title: 'Arrumar o quarto',
      description:
        'Esticar a cama, dobrar o cobertor e organizar os brinquedos na estante.',
      category: TaskCategory.ORGANIZACAO,
      points: 30,
      dueDate: daysFromNow(3),
      requiredProof: true,
      status: TaskStatus.EM_ANALISE,
      imageFileId: taskQuartoImageId,
    },
    update: {
      title: 'Arrumar o quarto',
      description:
        'Esticar a cama, dobrar o cobertor e organizar os brinquedos na estante.',
      category: TaskCategory.ORGANIZACAO,
      points: 30,
      dueDate: daysFromNow(3),
      requiredProof: true,
      status: TaskStatus.EM_ANALISE,
      imageFileId: taskQuartoImageId,
    },
  });

  await prisma.task.upsert({
    where: { id: SEED_IDS.tasks.leitura },
    create: {
      id: SEED_IDS.tasks.leitura,
      familyId: familySilva.id,
      title: 'Ler 20 minutos antes de dormir',
      description:
        'Escolher um livro da estante e ler um capítulo completo com atenção.',
      category: TaskCategory.LEITURA,
      points: 25,
      dueDate: daysFromNow(5),
      requiredProof: false,
      status: TaskStatus.ABERTA,
      imageFileId: taskLeituraImageId,
    },
    update: {
      title: 'Ler 20 minutos antes de dormir',
      description:
        'Escolher um livro da estante e ler um capítulo completo com atenção.',
      category: TaskCategory.LEITURA,
      points: 25,
      dueDate: daysFromNow(5),
      requiredProof: false,
      status: TaskStatus.ABERTA,
      imageFileId: taskLeituraImageId,
    },
  });

  await prisma.task.upsert({
    where: { id: SEED_IDS.tasks.pet },
    create: {
      id: SEED_IDS.tasks.pet,
      familyId: familySilva.id,
      title: 'Cuidar da água e ração do Rex',
      description:
        'Trocar a água por água fresca e colocar a porção de ração da tarde.',
      category: TaskCategory.PET,
      points: 20,
      dueDate: null,
      requiredProof: true,
      status: TaskStatus.ABERTA,
      imageFileId: taskPetImageId,
    },
    update: {
      title: 'Cuidar da água e ração do Rex',
      description:
        'Trocar a água por água fresca e colocar a porção de ração da tarde.',
      category: TaskCategory.PET,
      points: 20,
      dueDate: null,
      requiredProof: true,
      status: TaskStatus.ABERTA,
      imageFileId: taskPetImageId,
    },
  });

  await prisma.task.upsert({
    where: { id: SEED_IDS.tasks.matematica },
    create: {
      id: SEED_IDS.tasks.matematica,
      familyId: familySilva.id,
      title: 'Fazer a lição de matemática',
      description:
        'Completar os exercícios da página 42 do caderno de atividades.',
      category: TaskCategory.ESTUDO,
      points: 40,
      dueDate: daysFromNow(2),
      requiredProof: false,
      status: TaskStatus.FECHADA,
    },
    update: {
      title: 'Fazer a lição de matemática',
      description:
        'Completar os exercícios da página 42 do caderno de atividades.',
      category: TaskCategory.ESTUDO,
      points: 40,
      dueDate: daysFromNow(2),
      requiredProof: false,
      status: TaskStatus.FECHADA,
    },
  });

  await prisma.task.upsert({
    where: { id: SEED_IDS.tasks.brinquedos },
    create: {
      id: SEED_IDS.tasks.brinquedos,
      familyId: familySilva.id,
      title: 'Guardar os brinquedos da sala',
      description: 'Recolher todos os brinquedos do tapete e colocar no cesto.',
      category: TaskCategory.LIMPEZA,
      points: 15,
      dueDate: daysFromNow(1),
      requiredProof: false,
      status: TaskStatus.ABERTA,
    },
    update: {
      title: 'Guardar os brinquedos da sala',
      description: 'Recolher todos os brinquedos do tapete e colocar no cesto.',
      category: TaskCategory.LIMPEZA,
      points: 15,
      dueDate: daysFromNow(1),
      requiredProof: false,
      status: TaskStatus.ABERTA,
    },
  });

  await prisma.task.upsert({
    where: { id: SEED_IDS.tasks.plantas },
    create: {
      id: SEED_IDS.tasks.plantas,
      familyId: familyVovo.id,
      title: 'Ajudar a regar as plantas da varanda',
      description: 'Regar os vasinhos de tempero com o regador pequeno.',
      category: TaskCategory.AJUDA_DOMESTICA,
      points: 20,
      dueDate: daysFromNow(4),
      requiredProof: false,
      status: TaskStatus.ABERTA,
    },
    update: {
      title: 'Ajudar a regar as plantas da varanda',
      description: 'Regar os vasinhos de tempero com o regador pequeno.',
      category: TaskCategory.AJUDA_DOMESTICA,
      points: 20,
      dueDate: daysFromNow(4),
      requiredProof: false,
      status: TaskStatus.ABERTA,
    },
  });

  // 8. Conclusões de tarefas (1 EM_ANALISE com foto, 1 APROVADA, 1 RECUSADA)
  await prisma.taskCompletion.upsert({
    where: { id: SEED_IDS.completions.quartoPending },
    create: {
      id: SEED_IDS.completions.quartoPending,
      familyId: familySilva.id,
      taskId: SEED_IDS.tasks.quarto,
      childId: lucas.id,
      taskTitle: 'Arrumar o quarto',
      taskPoints: 30,
      taskCategory: TaskCategory.ORGANIZACAO,
      status: TaskCompletionStatus.EM_ANALISE,
      proofFileId: proofQuartoFileId,
      completedAt: hoursAgo(2),
    },
    update: {
      status: TaskCompletionStatus.EM_ANALISE,
      proofFileId: proofQuartoFileId,
      reviewedById: null,
      reviewedAt: null,
      rejectionReason: null,
    },
  });

  await prisma.taskCompletion.upsert({
    where: { id: SEED_IDS.completions.matematicaApproved },
    create: {
      id: SEED_IDS.completions.matematicaApproved,
      familyId: familySilva.id,
      taskId: SEED_IDS.tasks.matematica,
      childId: sofia.id,
      taskTitle: 'Fazer a lição de matemática',
      taskPoints: 40,
      taskCategory: TaskCategory.ESTUDO,
      status: TaskCompletionStatus.APROVADA,
      reviewedById: ana.id,
      completedAt: hoursAgo(26),
      reviewedAt: hoursAgo(24),
    },
    update: {
      status: TaskCompletionStatus.APROVADA,
      reviewedById: ana.id,
      reviewedAt: hoursAgo(24),
    },
  });

  await prisma.taskCompletion.upsert({
    where: { id: SEED_IDS.completions.brinquedosRejected },
    create: {
      id: SEED_IDS.completions.brinquedosRejected,
      familyId: familySilva.id,
      taskId: SEED_IDS.tasks.brinquedos,
      childId: lucas.id,
      taskTitle: 'Guardar os brinquedos da sala',
      taskPoints: 15,
      taskCategory: TaskCategory.LIMPEZA,
      status: TaskCompletionStatus.RECUSADA,
      reviewedById: carlos.id,
      completedAt: hoursAgo(18),
      reviewedAt: hoursAgo(16),
      rejectionReason: 'Faltou guardar os bloquinhos embaixo do sofá.',
    },
    update: {
      status: TaskCompletionStatus.RECUSADA,
      reviewedById: carlos.id,
      reviewedAt: hoursAgo(16),
      rejectionReason: 'Faltou guardar os bloquinhos embaixo do sofá.',
    },
  });

  // 9. Recompensas na loja da Família Silva
  await prisma.reward.upsert({
    where: { id: SEED_IDS.rewards.cinema },
    create: {
      id: SEED_IDS.rewards.cinema,
      familyId: familySilva.id,
      name: 'Noite de cinema com pipoca',
      description:
        'Você escolhe o filme da sexta-feira com pipoca quentinha na sala.',
      type: RewardType.PASSEIO,
      costPoints: 120,
      redemptionLimit: 4,
      redeemedQuantity: 0,
      active: true,
      imageFileId: rewardCinemaImageId,
    },
    update: {
      name: 'Noite de cinema com pipoca',
      description:
        'Você escolhe o filme da sexta-feira com pipoca quentinha na sala.',
      type: RewardType.PASSEIO,
      costPoints: 120,
      redemptionLimit: 4,
      redeemedQuantity: 0,
      active: true,
      imageFileId: rewardCinemaImageId,
    },
  });

  await prisma.reward.upsert({
    where: { id: SEED_IDS.rewards.sorvete },
    create: {
      id: SEED_IDS.rewards.sorvete,
      familyId: familySilva.id,
      name: 'Sorvete especial na sorveteria',
      description: 'Duas bolas do seu sabor favorito com cobertura.',
      type: RewardType.ITEM,
      costPoints: 60,
      redemptionLimit: null,
      redeemedQuantity: 1,
      active: true,
      imageFileId: rewardSorveteImageId,
    },
    update: {
      name: 'Sorvete especial na sorveteria',
      description: 'Duas bolas do seu sabor favorito com cobertura.',
      type: RewardType.ITEM,
      costPoints: 60,
      redemptionLimit: null,
      redeemedQuantity: 1,
      active: true,
      imageFileId: rewardSorveteImageId,
    },
  });

  await prisma.reward.upsert({
    where: { id: SEED_IDS.rewards.videogame },
    create: {
      id: SEED_IDS.rewards.videogame,
      familyId: familySilva.id,
      name: '1 hora extra de videogame',
      description: 'Tempo extra no fim de semana para jogar seu jogo favorito.',
      type: RewardType.TEMPO_TELA,
      costPoints: 80,
      redemptionLimit: 5,
      redeemedQuantity: 1,
      active: true,
      imageFileId: rewardVideogameImageId,
    },
    update: {
      name: '1 hora extra de videogame',
      description: 'Tempo extra no fim de semana para jogar seu jogo favorito.',
      type: RewardType.TEMPO_TELA,
      costPoints: 80,
      redemptionLimit: 5,
      redeemedQuantity: 1,
      active: true,
      imageFileId: rewardVideogameImageId,
    },
  });

  await prisma.reward.upsert({
    where: { id: SEED_IDS.rewards.almoco },
    create: {
      id: SEED_IDS.rewards.almoco,
      familyId: familySilva.id,
      name: 'Escolher o almoço de domingo',
      description: 'Você decide o cardápio especial da família no domingo.',
      type: RewardType.PRIVILEGIO,
      costPoints: 50,
      redemptionLimit: 2,
      redeemedQuantity: 0,
      active: true,
    },
    update: {
      name: 'Escolher o almoço de domingo',
      description: 'Você decide o cardápio especial da família no domingo.',
      type: RewardType.PRIVILEGIO,
      costPoints: 50,
      redemptionLimit: 2,
      redeemedQuantity: 0,
      active: true,
    },
  });

  // 10. Resgates (1 PENDENTE, 1 APROVADO, 1 RECUSADO)
  await prisma.rewardRedemption.upsert({
    where: { id: SEED_IDS.redemptions.sorvetePending },
    create: {
      id: SEED_IDS.redemptions.sorvetePending,
      familyId: familySilva.id,
      rewardId: SEED_IDS.rewards.sorvete,
      childId: sofia.id,
      rewardName: 'Sorvete especial na sorveteria',
      costPoints: 60,
      status: RewardRedemptionStatus.PENDENTE,
      createdAt: hoursAgo(1),
    },
    update: {
      status: RewardRedemptionStatus.PENDENTE,
      approvedById: null,
      approvedAt: null,
    },
  });

  await prisma.rewardRedemption.upsert({
    where: { id: SEED_IDS.redemptions.videogameApproved },
    create: {
      id: SEED_IDS.redemptions.videogameApproved,
      familyId: familySilva.id,
      rewardId: SEED_IDS.rewards.videogame,
      childId: lucas.id,
      rewardName: '1 hora extra de videogame',
      costPoints: 80,
      status: RewardRedemptionStatus.APROVADO,
      approvedById: ana.id,
      createdAt: hoursAgo(48),
      approvedAt: hoursAgo(46),
    },
    update: {
      status: RewardRedemptionStatus.APROVADO,
      approvedById: ana.id,
      approvedAt: hoursAgo(46),
    },
  });

  await prisma.rewardRedemption.upsert({
    where: { id: SEED_IDS.redemptions.almocoRejected },
    create: {
      id: SEED_IDS.redemptions.almocoRejected,
      familyId: familySilva.id,
      rewardId: SEED_IDS.rewards.almoco,
      childId: sofia.id,
      rewardName: 'Escolher o almoço de domingo',
      costPoints: 50,
      status: RewardRedemptionStatus.RECUSADO,
      approvedById: carlos.id,
      createdAt: hoursAgo(32),
      approvedAt: hoursAgo(30),
    },
    update: {
      status: RewardRedemptionStatus.RECUSADO,
      approvedById: carlos.id,
      approvedAt: hoursAgo(30),
    },
  });

  console.log('\nSeed concluído com sucesso!');
  console.log('Credenciais de demonstração:');
  console.log(
    `  Responsável (Admin): ana@mereceu.app / ${SEED_PASSWORD_PLAIN}`,
  );
  console.log(
    `  Responsável:         carlos@mereceu.app / ${SEED_PASSWORD_PLAIN}`,
  );
  console.log(
    '  Criança 1:           lucas / LUCA2026 (145 pts na Família Silva, 40 pts na Casa da Vovó)',
  );
  console.log(
    '  Criança 2:           sofia / SOFI2026 (90 pts na Família Silva)',
  );
  console.log(
    '  Códigos de convite:  SILVA1 (Família Silva) | VOVO26 (Casa da Vovó)',
  );
}

main()
  .catch((error) => {
    console.error('Erro ao executar seed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
