export const FAMILY_ROLES = ['ADMINISTRADOR', 'RESPONSAVEL'] as const;

export const TASK_CATEGORIES = [
  'LEITURA',
  'LIMPEZA',
  'ORGANIZACAO',
  'ESTUDO',
  'ATIVIDADE_FISICA',
  'BANHO',
  'HIGIENE',
  'ALIMENTACAO',
  'COMPORTAMENTO',
  'RESPONSABILIDADE',
  'AJUDA_DOMESTICA',
  'PET',
  'OUTRO',
] as const;

export const TASK_STATUSES = ['ABERTA', 'EM_ANALISE', 'FECHADA'] as const;

export const TASK_COMPLETION_STATUSES = [
  'EM_ANALISE',
  'APROVADA',
  'RECUSADA',
] as const;

export const REWARD_TYPES = [
  'ITEM',
  'PRIVILEGIO',
  'DINHEIRO',
  'PASSEIO',
  'TEMPO_TELA',
  'OUTRO',
] as const;

export const REWARD_REDEMPTION_STATUSES = [
  'PENDENTE',
  'APROVADO',
  'RECUSADO',
] as const;

export type FamilyRole = (typeof FAMILY_ROLES)[number];
export type TaskCategory = (typeof TASK_CATEGORIES)[number];
export type TaskStatus = (typeof TASK_STATUSES)[number];
export type TaskCompletionStatus = (typeof TASK_COMPLETION_STATUSES)[number];
export type RewardType = (typeof REWARD_TYPES)[number];
export type RewardRedemptionStatus =
  (typeof REWARD_REDEMPTION_STATUSES)[number];
