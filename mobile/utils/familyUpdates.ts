export type FamilyUpdate =
  | {
      type: 'tasks-changed';
      familyId: string;
    }
  | {
      type: 'points-changed';
      familyId: string;
      childId: string;
    }
  | {
      type: 'rewards-changed';
      familyId: string;
    }
  | {
      type: 'redemptions-changed';
      familyId: string;
    };

type FamilyUpdateListener = (
  update: FamilyUpdate,
) => void;

const listeners =
  new Set<FamilyUpdateListener>();

export function subscribeToFamilyUpdates(
  listener: FamilyUpdateListener,
): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function notifyFamilyUpdate(
  update: FamilyUpdate,
): void {
  listeners.forEach((listener) => {
    listener(update);
  });
}