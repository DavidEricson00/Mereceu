
import { z } from 'zod';

export const taskCategorySchema = z.enum([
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
]);

export const taskStatusSchema = z.enum([
  'PENDENTE',
  'EM_ANDAMENTO',
  'EM_ANALISE',
  'APROVADA',
  'RECUSADA',
]);

export type TaskCategory = z.infer<typeof taskCategorySchema>;

export type TaskStatus = z.infer<typeof taskStatusSchema>;
