import type { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

import type {
  RewardType,
} from '@/schemas/reward/reward-enums.schema';

type RewardTypePresentation = {
  label: string;
  icon: ComponentProps<typeof Ionicons>['name'];
};

export const REWARD_TYPES: Record<
  RewardType,
  RewardTypePresentation
> = {
  ITEM: {
    label: 'Item',
    icon: 'gift-outline',
  },

  PRIVILEGIO: {
    label: 'Privilégio',
    icon: 'star-outline',
  },

  DINHEIRO: {
    label: 'Dinheiro',
    icon: 'cash-outline',
  },

  PASSEIO: {
    label: 'Passeio',
    icon: 'map-outline',
  },

  TEMPO_TELA: {
    label: 'Tempo de tela',
    icon: 'phone-portrait-outline',
  },

  OUTRO: {
    label: 'Outro',
    icon: 'ellipsis-horizontal-outline',
  },
};