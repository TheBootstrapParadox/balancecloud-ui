import { describe, it, expect, beforeEach } from 'vitest';
import 'fake-indexeddb/auto';
import { db } from 'src/services/localDb';
import {
  enqueue,
  getPendingOps,
  removePendingOp,
  getPendingCount
} from 'src/services/syncQueue';

describe('syncQueue', () => {
  beforeEach(async () => {
    await db.pendingOps.clear();
  });

  it('enqueues a POST operation', async () => {
    await enqueue({ method: 'POST', url: '/transactions', body: { id: 'tx-1' } });

    const ops = await getPendingOps();
    expect(ops).toHaveLength(1);
    expect(ops[0]?.method).toBe('POST');
    expect(ops[0]?.url).toBe('/transactions');
    expect(ops[0]?.body).toEqual({ id: 'tx-1' });
    expect(ops[0]?.id).toBeTruthy();
    expect(ops[0]?.createdAt).toBeGreaterThan(0);
  });

  it('enqueues a PUT operation', async () => {
    await enqueue({ method: 'PUT', url: '/transactions/tx-1', body: { id: 'tx-1', amount: 50 } });

    const ops = await getPendingOps();
    expect(ops).toHaveLength(1);
    expect(ops[0]?.method).toBe('PUT');
  });

  it('enqueues a DELETE operation without body', async () => {
    await enqueue({ method: 'DELETE', url: '/transactions/tx-1' });

    const ops = await getPendingOps();
    expect(ops).toHaveLength(1);
    expect(ops[0]?.method).toBe('DELETE');
    expect(ops[0]?.body).toBeUndefined();
  });

  it('returns operations ordered by createdAt', async () => {
    await enqueue({ method: 'POST', url: '/transactions', body: { id: 'first' } });
    await new Promise((r) => setTimeout(r, 5)); // slight delay so createdAt differs
    await enqueue({ method: 'PUT', url: '/transactions/second', body: { id: 'second' } });

    const ops = await getPendingOps();
    expect(ops).toHaveLength(2);
    expect((ops[0]?.body as { id: string })?.id).toBe('first');
    expect((ops[1]?.body as { id: string })?.id).toBe('second');
  });

  it('removes a pending operation by id', async () => {
    await enqueue({ method: 'POST', url: '/transactions', body: {} });
    const ops = await getPendingOps();
    const opId = ops[0]!.id;

    await removePendingOp(opId);

    expect(await getPendingCount()).toBe(0);
  });

  it('getPendingCount returns the correct count', async () => {
    expect(await getPendingCount()).toBe(0);

    await enqueue({ method: 'POST', url: '/transactions', body: {} });
    expect(await getPendingCount()).toBe(1);

    await enqueue({ method: 'DELETE', url: '/transactions/x' });
    expect(await getPendingCount()).toBe(2);
  });
});
