import { Colors } from '@/constants/colors';
import type { RewardRedemptionStatus } from '@/schemas/reward-redemption/reward-redemption-enums.schema';

interface RedemptionStatusInfo {
  label: string;
  color: string;
  backgroundColor: string;
  borderColor: string;
}

export const REWARD_REDEMPTION_STATUSES: Record<
  RewardRedemptionStatus,
  RedemptionStatusInfo
> = {
  PENDENTE: {
    label: 'Esperando o responsável',
    color: Colors.warning,
    backgroundColor: Colors.warningSoft,
    borderColor: Colors.warningBorder,
  },
  APROVADO: {
    label: 'Aprovado',
    color: Colors.success,
    backgroundColor: Colors.successSoft,
    borderColor: Colors.successBorder,
  },
  RECUSADO: {
    label: 'Recusado',
    color: Colors.danger,
    backgroundColor: Colors.dangerSoft,
    borderColor: Colors.dangerBorder,
  },
};
