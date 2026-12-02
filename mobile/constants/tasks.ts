
import type { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

import type {
  TaskCategory,
  TaskStatus,
} from '@/schemas/task/task-enums.schema';

type IconName = ComponentProps<typeof Ionicons>['name'];

interface CategoryInfo {
  label: string;
  icon: IconName;
}

export const TASK_CATEGORIES: Record<
  TaskCategory,
  CategoryInfo
> = {
  LEITURA: {
    label: 'Leitura',
    icon: 'book-outline',
  },
  LIMPEZA: {
    label: 'Limpeza',
    icon: 'sparkles-outline',
  },
  ORGANIZACAO: {
    label: 'Organização',
    icon: 'albums-outline',
  },
  ESTUDO: {
    label: 'Estudo',
    icon: 'school-outline',
  },
  ATIVIDADE_FISICA: {
    label: 'Atividade física',
    icon: 'fitness-outline',
  },
  BANHO: {
    label: 'Banho',
    icon: 'water-outline',
  },
  HIGIENE: {
    label: 'Higiene',
    icon: 'heart-outline',
  },
  ALIMENTACAO: {
    label: 'Alimentação',
    icon: 'restaurant-outline',
  },
  COMPORTAMENTO: {
    label: 'Comportamento',
    icon: 'happy-outline',
  },
  RESPONSABILIDADE: {
    label: 'Responsabilidade',
    icon: 'shield-checkmark-outline',
  },
  AJUDA_DOMESTICA: {
    label: 'Ajuda doméstica',
    icon: 'home-outline',
  },
  PET: {
    label: 'Cuidados com pet',
    icon: 'paw-outline',
  },
  OUTRO: {
    label: 'Outro',
    icon: 'ellipsis-horizontal-outline',
  },
};

export const TASK_STATUS_LABELS: Record<
  TaskStatus,
  string
> = {
  PENDENTE: 'Pendente',
  EM_ANDAMENTO: 'Em andamento',
  EM_ANALISE: 'Em análise',
  APROVADA: 'Aprovada',
  RECUSADA: 'Recusada',
};
