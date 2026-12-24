import { db } from 'src/services/localDb';
import type { PendingOperation } from 'src/services/localDb';
import Storage from 'src/utils/storage';
import { uuid4 } from 'src/utils/random';

/** The id of the user whose session is stored on this device, if any. */
export function signedInUserId(): string | undefined {
  return Storage.getJSON<{ id?: string } | null>('user')?.id ?? undefined;
}

export async function enqueue(op: Omit<PendingOperation, 'id' | 'createdAt' | 'ownerId'>): Promise<void> {
  const ownerId = signedInUserId();
  await db.pendingOps.add({
    ...op,
    id: uuid4(),
    createdAt: Date.now(),
    // An undefined key cannot be indexed, so the field is left out when there is no owner.
    ...(ownerId ? { ownerId } : {})
  });
}

export async function getPendingOps(ownerId: string): Promise<PendingOperation[]> {
  return db.pendingOps.where('ownerId').equals(ownerId).sortBy('createdAt');
}

export async function removePendingOp(id: string): Promise<void> {
  await db.pendingOps.delete(id);
}

export async function getPendingCount(ownerId: string | undefined): Promise<number> {
  if (!ownerId) return 0;
  return db.pendingOps.where('ownerId').equals(ownerId).count();
}
