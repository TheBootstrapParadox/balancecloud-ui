import { isAxiosError } from 'axios';
import { db } from 'src/services/localDb';
import type { PendingOperation } from 'src/services/localDb';
import { uuid4 } from 'src/utils/random';

/**
 * Queues a change for later sync. The owner is the user who made the change, captured when
 * the change was made. Undefined when no user could be known: such a change is kept, never sent.
 */
export async function enqueue(
  op: Omit<PendingOperation, 'id' | 'createdAt' | 'ownerId'>,
  ownerId: string | undefined
): Promise<void> {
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

/**
 * True when a failed send should be retried later: no answer at all, a server error, or a
 * status that may pass (401 after a refresh, 408, 429). Any other answer is a refusal of
 * this change. Errors without a status are kept, never discarded.
 */
export function isTemporaryFailure(error: unknown): boolean {
  if (!isAxiosError(error)) return true;
  const status = error.response?.status;
  if (status === undefined) return true;
  return status === 401 || status === 408 || status === 429 || status >= 500;
}

/** The status the server refused a change with, or undefined when it gave none. */
export function refusalStatus(error: unknown): number | undefined {
  return isAxiosError(error) ? error.response?.status : undefined;
}

/**
 * The record a change acts on. Changes to the same record depend on each other, so a
 * refused change holds back the later changes that name the same record.
 */
export function recordKey(op: Pick<PendingOperation, 'id' | 'method' | 'url' | 'body'>): string {
  const [resource, id] = op.url.split('/').filter(Boolean);
  if (id !== undefined) return `${resource}/${id}`;
  const bodyId = (op.body as { id?: unknown } | undefined)?.id;
  if (resource !== undefined && typeof bodyId === 'string') return `${resource}/${bodyId}`;
  // A create without a known id depends on nothing else.
  return op.method === 'POST' ? op.id : (resource ?? op.id);
}

/** Marks a change the server refused. The change stays queued until the user retries or deletes it. */
export async function markRefused(id: string, status: number): Promise<void> {
  const op = await db.pendingOps.get(id);
  if (!op) return;
  await db.pendingOps.put({ ...op, refused: { status, at: Date.now() } });
}

/** Clears the refused mark, so the change is sent again on the next flush. */
export async function clearRefused(ownerId: string): Promise<void> {
  const ops = await getPendingOps(ownerId);
  await Promise.all(ops.filter((op) => op.refused).map(async (op) => {
    const { refused: _refused, ...rest } = op;
    await db.pendingOps.put(rest);
  }));
}
