import prisma from '@config/prisma.js';

import {
  TaskCompletionStatus,
  TaskStatus,
  type TaskCategory,
} from '@/generated/prisma/enums.js';
import {
  photoSelect,
  type StoredPhoto,
} from '@/repositories/file.repository.js';

export type TaskCompletionData = {
  id: string;
  taskId: string | null;
  childId: string;
  taskTitle: string;
  taskPoints: number;
  taskCategory: TaskCategory;
  status: TaskCompletionStatus;
  completedAt: Date;
  reviewedById: string | null;
  reviewedAt: Date | null;
  rejectionReason: string | null;
  proof: StoredPhoto;
  task: {
    id: string;
    title: string;
    category: TaskCategory;
    points: number;
    requiredProof: boolean;
    status: TaskStatus;
  } | null;
  child: {
    id: string;
    name: string;
    username: string;
    photo: StoredPhoto;
  };
  reviewedBy: {
    id: string;
    name: string;
    photo: StoredPhoto;
  } | null;
};

export type FindTaskCompletionsFilters = {
  status?: TaskCompletionStatus;
  childId?: string;
  taskId?: string;
};

export type SubmitTaskCompletionParams = {
  familyId: string;
  taskId: string;
  childId: string;
  taskTitle: string;
  taskPoints: number;
  taskCategory: TaskCategory;
  proofFileId?: string;
};

export type ApproveTaskCompletionParams = {
  familyId: string;
  completionId: string;
  taskId: string | null;
  childId: string;
  points: number;
  reviewedById: string;
  reviewedAt: Date;
};

export type ApproveTaskCompletionResult =
  | { status: 'APPROVED'; completion: TaskCompletionData }
  | { status: 'NOT_IN_REVIEW' }
  | { status: 'CHILD_NOT_IN_FAMILY' };

export type RejectTaskCompletionParams = {
  familyId: string;
  completionId: string;
  taskId: string | null;
  reviewedById: string;
  reviewedAt: Date;
  rejectionReason: string | null;
};

export type CancelTaskCompletionParams = {
  familyId: string;
  completionId: string;
  childId: string;
  taskId: string | null;
};

class ChildNotInFamilyRollbackError extends Error {
  constructor() {
    super('CHILD_NOT_IN_FAMILY');
  }
}

const taskCompletionSelect = {
  id: true,
  taskId: true,
  childId: true,
  taskTitle: true,
  taskPoints: true,
  taskCategory: true,
  status: true,
  completedAt: true,
  reviewedById: true,
  reviewedAt: true,
  rejectionReason: true,
  proof: photoSelect,
  task: {
    select: {
      id: true,
      title: true,
      category: true,
      points: true,
      requiredProof: true,
      status: true,
    },
  },
  child: {
    select: {
      id: true,
      name: true,
      username: true,
      photo: photoSelect,
    },
  },
  reviewedBy: {
    select: {
      id: true,
      name: true,
      photo: photoSelect,
    },
  },
} as const;

export async function findByIdInFamily(
  familyId: string,
  completionId: string,
): Promise<TaskCompletionData | null> {
  return prisma.taskCompletion.findFirst({
    where: {
      id: completionId,
      familyId,
    },
    select: taskCompletionSelect,
  });
}

export async function findManyInFamily(
  familyId: string,
  filters: FindTaskCompletionsFilters = {},
): Promise<TaskCompletionData[]> {
  return prisma.taskCompletion.findMany({
    where: {
      familyId,
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.childId ? { childId: filters.childId } : {}),
      ...(filters.taskId ? { taskId: filters.taskId } : {}),
    },
    select: taskCompletionSelect,
    orderBy: [{ completedAt: 'desc' }, { id: 'desc' }],
  });
}

export async function submitCompletion(
  params: SubmitTaskCompletionParams,
): Promise<TaskCompletionData | null> {
  return prisma.$transaction(async (tx) => {
    const updatedTask = await tx.task.updateMany({
      where: {
        id: params.taskId,
        familyId: params.familyId,
        status: TaskStatus.ABERTA,
      },
      data: {
        status: TaskStatus.EM_ANALISE,
      },
    });

    if (updatedTask.count === 0) {
      return null;
    }

    return tx.taskCompletion.create({
      data: {
        familyId: params.familyId,
        taskId: params.taskId,
        childId: params.childId,
        taskTitle: params.taskTitle,
        taskPoints: params.taskPoints,
        taskCategory: params.taskCategory,
        status: TaskCompletionStatus.EM_ANALISE,
        ...(params.proofFileId ? { proofFileId: params.proofFileId } : {}),
      },
      select: taskCompletionSelect,
    });
  });
}

export async function approveCompletion(
  params: ApproveTaskCompletionParams,
): Promise<ApproveTaskCompletionResult> {
  try {
    return await prisma.$transaction(async (tx) => {
      const updatedCompletion = await tx.taskCompletion.updateMany({
        where: {
          id: params.completionId,
          familyId: params.familyId,
          status: TaskCompletionStatus.EM_ANALISE,
        },
        data: {
          status: TaskCompletionStatus.APROVADA,
          reviewedById: params.reviewedById,
          reviewedAt: params.reviewedAt,
        },
      });

      if (updatedCompletion.count === 0) {
        return { status: 'NOT_IN_REVIEW' as const };
      }

      const updatedFamilyChild = await tx.familyChild.updateMany({
        where: {
          familyId: params.familyId,
          childId: params.childId,
          leftAt: null,
        },
        data: {
          points: { increment: params.points },
        },
      });

      if (updatedFamilyChild.count === 0) {
        throw new ChildNotInFamilyRollbackError();
      }

      if (params.taskId) {
        await tx.task.update({
          where: { id: params.taskId, familyId: params.familyId },
          data: { status: TaskStatus.FECHADA },
        });
      }

      const completion = await tx.taskCompletion.findUniqueOrThrow({
        where: { id: params.completionId },
        select: taskCompletionSelect,
      });

      return { status: 'APPROVED' as const, completion };
    });
  } catch (error) {
    if (error instanceof ChildNotInFamilyRollbackError) {
      return { status: 'CHILD_NOT_IN_FAMILY' };
    }

    throw error;
  }
}

export async function rejectCompletion(
  params: RejectTaskCompletionParams,
): Promise<TaskCompletionData | null> {
  return prisma.$transaction(async (tx) => {
    const updatedCompletion = await tx.taskCompletion.updateMany({
      where: {
        id: params.completionId,
        familyId: params.familyId,
        status: TaskCompletionStatus.EM_ANALISE,
      },
      data: {
        status: TaskCompletionStatus.RECUSADA,
        reviewedById: params.reviewedById,
        reviewedAt: params.reviewedAt,
        rejectionReason: params.rejectionReason,
      },
    });

    if (updatedCompletion.count === 0) {
      return null;
    }

    if (params.taskId) {
      await tx.task.update({
        where: { id: params.taskId, familyId: params.familyId },
        data: { status: TaskStatus.ABERTA },
      });
    }

    return tx.taskCompletion.findUniqueOrThrow({
      where: { id: params.completionId },
      select: taskCompletionSelect,
    });
  });
}

export async function cancelCompletion(
  params: CancelTaskCompletionParams,
): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const deleted = await tx.taskCompletion.deleteMany({
      where: {
        id: params.completionId,
        familyId: params.familyId,
        childId: params.childId,
        status: TaskCompletionStatus.EM_ANALISE,
      },
    });

    if (deleted.count === 0) {
      return false;
    }

    if (params.taskId) {
      await tx.task.update({
        where: { id: params.taskId, familyId: params.familyId },
        data: { status: TaskStatus.ABERTA },
      });
    }

    return true;
  });
}
