import type { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

import type { RewardType } from '@/schemas/reward/reward-enums.schema';
import type { RewardRedemptionStatus } from '@/schemas/reward-redemption/reward-redemption-enums.schema';
import type { TaskCategory, TaskStatus } from '@/schemas/task/task-enums.schema';
import type { TaskCompletionStatus } from '@/schemas/task-completion/task-completion-enums.schema';

export type AppIconName = ComponentProps<typeof Ionicons>['name'];

export const TASK_CATEGORY_ICONS: Record<TaskCategory, AppIconName> = {
  LEITURA: 'book-outline',
  LIMPEZA: 'sparkles-outline',
  ORGANIZACAO: 'file-tray-stacked-outline',
  ESTUDO: 'school-outline',
  ATIVIDADE_FISICA: 'bicycle-outline',
  BANHO: 'water-outline',
  HIGIENE: 'happy-outline',
  ALIMENTACAO: 'nutrition-outline',
  COMPORTAMENTO: 'heart-outline',
  RESPONSABILIDADE: 'shield-checkmark-outline',
  AJUDA_DOMESTICA: 'home-outline',
  PET: 'paw-outline',
  OUTRO: 'star-outline',
};

export const REWARD_TYPE_ICONS: Record<RewardType, AppIconName> = {
  ITEM: 'gift-outline',
  PRIVILEGIO: 'ribbon-outline',
  DINHEIRO: 'cash-outline',
  PASSEIO: 'compass-outline',
  TEMPO_TELA: 'game-controller-outline',
  OUTRO: 'sparkles-outline',
};

export const TASK_STATUS_ICONS: Record<TaskStatus, AppIconName> = {
  ABERTA: 'radio-button-off-outline',
  EM_ANALISE: 'time-outline',
  FECHADA: 'checkmark-circle',
};

export const COMPLETION_STATUS_ICONS: Record<TaskCompletionStatus, AppIconName> =
  {
    EM_ANALISE: 'time-outline',
    APROVADA: 'checkmark-circle',
    RECUSADA: 'close-circle',
  };

export const REDEMPTION_STATUS_ICONS: Record<
  RewardRedemptionStatus,
  AppIconName
> = {
  PENDENTE: 'time-outline',
  APROVADO: 'checkmark-circle',
  RECUSADO: 'close-circle',
};

export const APP_ICONS = {
  points: 'star',
  pointsOutline: 'star-outline',
  trophy: 'trophy',
  family: 'people-outline',
  familyActive: 'people',
  home: 'home-outline',
  homeActive: 'home',
  tasks: 'checkmark-circle-outline',
  tasksActive: 'checkmark-circle',
  store: 'storefront-outline',
  storeActive: 'storefront',
  review: 'clipboard-outline',
  reviewActive: 'clipboard',
  history: 'time-outline',
  historyActive: 'time',
  rewards: 'gift-outline',
  child: 'happy-outline',
  shield: 'shield-checkmark-outline',
  settings: 'settings-outline',
  calendar: 'calendar-outline',
  clock: 'time-outline',
  expand: 'expand-outline',
  profile: 'person-outline',
  back: 'arrow-back',
  close: 'close',
  add: 'add',
  camera: 'camera-outline',
  image: 'image-outline',
  mail: 'mail-outline',
  lock: 'lock-closed-outline',
  key: 'key-outline',
  eye: 'eye-outline',
  eyeOff: 'eye-off-outline',
  copy: 'copy-outline',
  refresh: 'refresh-outline',
  trash: 'trash-outline',
  edit: 'create-outline',
  logout: 'log-out-outline',
  chevronRight: 'chevron-forward',
  info: 'information-circle-outline',
  warning: 'alert-circle-outline',
  success: 'checkmark-circle',
  error: 'close-circle',
} as const satisfies Record<string, AppIconName>;
