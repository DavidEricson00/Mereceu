import { Badge, type BadgeTone } from '@/components/ui';
import { REWARD_REDEMPTION_STATUSES } from '@/constants/reward-redemptions';
import { REDEMPTION_STATUS_ICONS } from '@/constants/theme';
import type { RewardRedemptionStatus } from '@/schemas/reward-redemption/reward-redemption-enums.schema';

interface RedemptionStatusBadgeProps {
  status: RewardRedemptionStatus;
}

const TONE_MAP: Record<RewardRedemptionStatus, BadgeTone> = {
  PENDENTE: 'warning',
  APROVADO: 'success',
  RECUSADO: 'danger',
};

export function RedemptionStatusBadge({ status }: RedemptionStatusBadgeProps) {
  const info = REWARD_REDEMPTION_STATUSES[status];

  return (
    <Badge
      label={info.label}
      tone={TONE_MAP[status]}
      icon={REDEMPTION_STATUS_ICONS[status]}
    />
  );
}
