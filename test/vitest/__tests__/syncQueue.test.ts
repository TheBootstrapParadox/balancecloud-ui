import { describe, it, expect, beforeEach } from 'vitest';
import 'fake-indexeddb/auto';
import { db } from 'src/services/localDb';
import Storage from 'src/utils/storage';
import {
  enqueue,
  getPendingOps,
  removePendingOp,
  getPendingCount
} from 'src/services/syncQueue';

const signIn = (id: string) => Storage.setJSON('user', { id });

describe('syncQueue', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await db.pendingOps.clear();
    signIn('u1');
  });

  it('enqueues a POST operation', async () => {
    await enqueue({ method: 'POST', url: '/transactions', body: { id: 'tx-1' } }, 'u1');

    const ops = await getPendingOps('u1');
    expect(ops).toHaveLength(1);
    expect(ops[0]?.method).toBe('POST');
    expect(ops[0]?.url).toBe('/transactions');
    expect(ops[0]?.body).toEqual({ id: 'tx-1' });
    expect(ops[0]?.id).toBeTruthy();
    expect(ops[0]?.createdAt).toBeGreaterThan(0);
  });

  it('stamps the owner it is given', async () => {
    await enqueue({ method: 'DELETE', url: '/transactions/tx-1' }, 'u1');

    const [op] = await getPendingOps('u1');
    expect(op?.ownerId).toBe('u1');
  });

  it('does not take the owner from the stored user', async () => {
    await enqueue({ method: 'DELETE', url: '/transactions/tx-1' }, 'u2');

    expect(await getPendingOps('u1')).toEqual([]);
    expect(await getPendingOps('u2')).toHaveLength(1);
  });

  it('leaves the owner empty when none is given', async () => {
    await enqueue({ method: 'DELETE', url: '/transactions/tx-1' }, undefined);

    const [op] = await db.pendingOps.toArray();
    expect(op?.ownerId).toBeUndefined();
    expect(await getPendingOps('u1')).toEqual([]);
  });

  it('enqueues a PUT operation', async () => {
    await enqueue({ method: 'PUT', url: '/transactions/tx-1', body: { id: 'tx-1', amount: 50 } }, 'u1');

    const ops = await getPendingOps('u1');
    expect(ops).toHaveLength(1);
    expect(ops[0]?.method).toBe('PUT');
  });

  it('enqueues a DELETE operation without body', async () => {
    await enqueue({ method: 'DELETE', url: '/transactions/tx-1' }, 'u1');

    const ops = await getPendingOps('u1');
    expect(ops).toHaveLength(1);
    expect(ops[0]?.method).toBe('DELETE');
    expect(ops[0]?.body).toBeUndefined();
  });

  it('returns operations ordered by createdAt', async () => {
    await enqueue({ method: 'POST', url: '/transactions', body: { id: 'first' } }, 'u1');
    await new Promise((r) => setTimeout(r, 5)); // slight delay so createdAt differs
    await enqueue({ method: 'PUT', url: '/transactions/second', body: { id: 'second' } }, 'u1');

    const ops = await getPendingOps('u1');
    expect(ops).toHaveLength(2);
    expect((ops[0]?.body as { id: string })?.id).toBe('first');
    expect((ops[1]?.body as { id: string })?.id).toBe('second');
  });

  it('returns only the given owner\'s operations', async () => {
    await enqueue({ method: 'POST', url: '/transactions', body: { id: 'mine' } }, 'u1');
    await enqueue({ method: 'POST', url: '/transactions', body: { id: 'theirs' } }, 'u2');

    const ops = await getPendingOps('u1');
    expect(ops.map((op) => (op.body as { id: string }).id)).toEqual(['mine']);
    expect(await getPendingOps('u2')).toHaveLength(1);
  });

  it('removes a pending operation by id', async () => {
    await enqueue({ method: 'POST', url: '/transactions', body: {} }, 'u1');
    const ops = await getPendingOps('u1');
    const opId = ops[0]!.id;

    await removePendingOp(opId);

    expect(await getPendingCount('u1')).toBe(0);
  });

  it('getPendingCount counts only the given owner\'s operations', async () => {
    expect(await getPendingCount('u1')).toBe(0);

    await enqueue({ method: 'POST', url: '/transactions', body: {} }, 'u1');
    expect(await getPendingCount('u1')).toBe(1);

    await enqueue({ method: 'DELETE', url: '/transactions/x' }, 'u1');
    expect(await getPendingCount('u1')).toBe(2);
    expect(await getPendingCount('u2')).toBe(0);
  });
});

describe('sync failures', () => {
  it('treats offline, timeouts, 401, 408, 429 and 5xx as temporary', async () => {
    const { isTemporaryFailure } = await import('src/services/syncQueue');
    const failure = (status?: number) => Object.assign(new Error('x'), {
      isAxiosError: true,
      response: status === undefined ? undefined : { status }
    });
    for (const e of [failure(), failure(401), failure(408), failure(429), failure(500), failure(503), new Error('timeout')]) {
      expect(isTemporaryFailure(e)).toBe(true);
    }
  });

  it('treats other 4xx answers as permanent refusals', async () => {
    const { isTemporaryFailure } = await import('src/services/syncQueue');
    for (const status of [400, 403, 404, 409, 422]) {
      expect(isTemporaryFailure(Object.assign(new Error('x'), { isAxiosError: true, response: { status } }))).toBe(false);
    }
  });

  it('keys a change by the record it changes', async () => {
    const { recordKey } = await import('src/services/syncQueue');
    expect(recordKey({ id: 'a', method: 'POST', url: '/transactions', body: { id: 't9' } })).toBe('transactions/t9');
    expect(recordKey({ id: 'b', method: 'PUT', url: '/transactions/t9', body: {} })).toBe('transactions/t9');
    expect(recordKey({ id: 'c', method: 'POST', url: '/transactions', body: {} })).toBe('c');
    expect(recordKey({ id: 'd', method: 'POST', url: '/settings/currency', body: { value: '€' } })).toBe('settings/currency');
    expect(recordKey({ id: 'e', method: 'PUT', url: '/me', body: {} })).toBe('me');
  });
});
