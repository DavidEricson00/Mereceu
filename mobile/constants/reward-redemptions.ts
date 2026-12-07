import type {
  RewardRedemptionStatus,
} from '@/schemas/reward-redemption/reward-redemption-enums.schema';

interface RedemptionStatusInfo {
  label: string;
  color: string;
  backgroundColor: string;
}

export const REWARD_REDEMPTION_STATUSES: Record<
  RewardRedemptionStatus,
  RedemptionStatusInfo
> = {
  PENDENTE: {
    label: 'Aguardando aprovação',
    color: '#986900',
    backgroundColor: '#FFF5D6',
  },

  APROVADO: {
    label: 'Aprovado',
    color: '#216E39',
    backgroundColor: '#E8F5E9',
  },

  RECUSADO: {
    label: 'Recusado',
    color: '#B42318',
    backgroundColor: '#FFF1F0',
  },
};