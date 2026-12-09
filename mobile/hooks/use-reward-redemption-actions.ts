import {
  useCallback,
  useRef,
  useState,
} from 'react';

import type {
  RewardRedemptionResponse,
} from '@/schemas/reward-redemption/reward-redemption-response.schema';

import {
  approveRewardRedemption,
  rejectRewardRedemption,
  requestRewardRedemption,
} from '@/services/rewardRedemptionService';

import {
  notifyFamilyUpdate,
} from '@/utils/familyUpdates';

import type {
  RedemptionAction,
} from '@/utils/rewardRedemptionErrors';

interface ProcessingState {
  action: RedemptionAction;
  targetId: string;
}

type AfterSuccess = (
  redemption: RewardRedemptionResponse,
) => void | Promise<void>;

export function useRewardRedemptionActions() {
  const processingRef = useRef(false);

  const [processing, setProcessing] =
    useState<ProcessingState | null>(null);

  const execute = useCallback(
    async (
      action: RedemptionAction,
      targetId: string,
      familyId: string,
      operation: () =>
        Promise<RewardRedemptionResponse>,
      afterSuccess?: AfterSuccess,
    ): Promise<
      RewardRedemptionResponse | undefined
    > => {
      if (processingRef.current) {
        return undefined;
      }

      processingRef.current = true;

      setProcessing({
        action,
        targetId,
      });

      try {
        const redemption = await operation();

        if (
          action === 'request' ||
          action === 'reject'
        ) {
          notifyFamilyUpdate({
            type: 'points-changed',
            familyId,
            childId: redemption.child.id,
          });

          notifyFamilyUpdate({
            type: 'rewards-changed',
            familyId,
          });
        }

        notifyFamilyUpdate({
          type: 'redemptions-changed',
          familyId,
        });

        if (afterSuccess) {
          await afterSuccess(redemption);
        }

        return redemption;
      } finally {
        processingRef.current = false;
        setProcessing(null);
      }
    },
    [],
  );

  const request = useCallback(
    (
      familyId: string,
      rewardId: string,
      afterSuccess?: AfterSuccess,
    ) =>
      execute(
        'request',
        rewardId,
        familyId,
        () =>
          requestRewardRedemption(
            familyId,
            rewardId,
          ),
        afterSuccess,
      ),
    [execute],
  );

  const approve = useCallback(
    (
      familyId: string,
      redemptionId: string,
      afterSuccess?: AfterSuccess,
    ) =>
      execute(
        'approve',
        redemptionId,
        familyId,
        () =>
          approveRewardRedemption(
            familyId,
            redemptionId,
          ),
        afterSuccess,
      ),
    [execute],
  );

  const reject = useCallback(
    (
      familyId: string,
      redemptionId: string,
      afterSuccess?: AfterSuccess,
    ) =>
      execute(
        'reject',
        redemptionId,
        familyId,
        () =>
          rejectRewardRedemption(
            familyId,
            redemptionId,
          ),
        afterSuccess,
      ),
    [execute],
  );

  return {
    processing,
    isProcessing: processing !== null,
    request,
    approve,
    reject,
  };
}