import { db } from 'src/services/localDb';
import type { PendingOperation } from 'src/services/localDb';
import { uuid4 } from 'src/utils/random';

export async function enqueue(op: Omit<PendingOperation, 'id' | 'createdAt'>): Promise<void> {
  await db.pendingOps.add({
    ...op,
    id: uuid4(),
    createdAt: Date.now()
  });
}

export async function getPendingOps(): Promise<PendingOperation[]> {
  return db.pendingOps.orderBy('createdAt').toArray();
}

export async function removePendingOp(id: string): Promise<void> {
  await db.pendingOps.delete(id);
}

export async function getPendingCount(): Promise<number> {
  return db.pendingOps.count();
}
