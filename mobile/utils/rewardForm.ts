import type {
  RewardType,
} from '@/schemas/reward/reward-enums.schema';

import type {
  CreateRewardInput,
} from '@/schemas/reward/create-reward.schema';

import type {
  UpdateRewardInput,
} from '@/schemas/reward/update-reward.schema';

import type {
  RewardResponse,
  RewardSummary,
} from '@/schemas/reward/reward-response.schema';

export interface RewardFormValues {
  name: string;
  description: string;
  type: RewardType | '';
  costPoints: string;
  redemptionLimit: string;
  active: boolean;
}

export const EMPTY_REWARD_FORM: RewardFormValues = {
  name: '',
  description: '',
  type: '',
  costPoints: '',
  redemptionLimit: '',
  active: true,
};

function parsePositiveInteger(
  value: string,
  fieldName: string,
): number {
  const normalized = value.trim();

  if (!/^\d+$/.test(normalized)) {
    throw new Error(
      `${fieldName} deve ser um número inteiro positivo.`,
    );
  }

  const number = Number(normalized);

  if (!Number.isSafeInteger(number) || number < 1) {
    throw new Error(
      `${fieldName} deve ser maior que zero.`,
    );
  }

  return number;
}

export function rewardToFormValues(
  reward: RewardResponse,
): RewardFormValues {
  return {
    name: reward.name,
    description: reward.description ?? '',
    type: reward.type,
    costPoints: String(reward.costPoints),

    redemptionLimit:
      reward.redemptionLimit === null
        ? ''
        : String(reward.redemptionLimit),

    active: reward.active,
  };
}

export function formToCreateInput(
  values: RewardFormValues,
): CreateRewardInput {
  if (!values.type) {
    throw new Error(
      'Selecione um tipo de recompensa.',
    );
  }

  const costPoints = parsePositiveInteger(
    values.costPoints,
    'O custo em pontos',
  );

  if (costPoints > 100_000) {
    throw new Error(
      'O custo deve ser de no máximo 100.000 pontos.',
    );
  }

  const redemptionLimit =
    values.redemptionLimit.trim() === ''
      ? null
      : parsePositiveInteger(
          values.redemptionLimit,
          'O limite de resgates',
        );

  return {
    name: values.name.trim(),
    description: values.description.trim() || null,
    type: values.type,
    costPoints,
    redemptionLimit,
    active: values.active,
  };
}

export function buildRewardChanges(
  original: RewardResponse,
  values: RewardFormValues,
  removeImage: boolean,
): UpdateRewardInput {
  const current = formToCreateInput(values);

  const changes: UpdateRewardInput = {};

  if (current.name !== original.name.trim()) {
    changes.name = current.name;
  }

  const originalDescription =
    original.description?.trim() || null;

  if (current.description !== originalDescription) {
    changes.description = current.description;
  }

  if (current.type !== original.type) {
    changes.type = current.type;
  }

  if (current.costPoints !== original.costPoints) {
    changes.costPoints = current.costPoints;
  }

  if (
    current.redemptionLimit !== original.redemptionLimit
  ) {
    changes.redemptionLimit = current.redemptionLimit;
  }

  if (current.active !== original.active) {
    changes.active = current.active;
  }

  if (removeImage && original.imageUrl) {
    changes.removeImage = true;
  }

  return changes;
}

export function hasRewardFormChanges(
  original: RewardResponse,
  values: RewardFormValues,
  hasNewImage: boolean,
  removeImage: boolean,
): boolean {
  if (hasNewImage) {
    return true;
  }

  try {
    const changes = buildRewardChanges(
      original,
      values,
      removeImage,
    );

    return Object.keys(changes).length > 0;
  } catch {
    return true;
  }
}

export function getRemainingRedemptions(
  reward: Pick<
    RewardSummary,
    'redemptionLimit' | 'redeemedQuantity'
  >,
): number | null {
  if (reward.redemptionLimit === null) {
    return null;
  }

  return Math.max(
    0,
    reward.redemptionLimit - reward.redeemedQuantity,
  );
}

export function getRedemptionAvailabilityLabel(
  reward: Pick<
    RewardSummary,
    'redemptionLimit' | 'redeemedQuantity'
  >,
): string {
  const remaining = getRemainingRedemptions(reward);

  if (remaining === null) {
    return 'Resgates ilimitados';
  }

  if (remaining === 0) {
    return 'Esgotada';
  }

  if (remaining === 1) {
    return 'Resta 1';
  }

  return `Restam ${remaining}`;
}