import { db } from './localDb';
import type { SessionScope } from './session';

// The cache tables a user's data is kept in. keyValue holds the cache owner and the settings.
export type CachedTable = 'accounts' | 'transactions' | 'transactionNames' | 'keyValue';

// keyValue entry: the user whose cached data this device holds (see openspec bal-51, design.md).
export const CACHE_OWNER = 'cacheOwner';

const scopeOf = (tables: CachedTable[]) => [...new Set<CachedTable>([...tables, 'keyValue'])]
  .map((name) => db.table(name));

/** True when the cache on this device belongs to `owner`. No owner owns nothing. */
export async function cacheBelongsTo(owner: string | null | undefined): Promise<boolean> {
  if (!owner) return false;
  return (await db.keyValue.get(CACHE_OWNER))?.value === owner;
}

/**
 * Reads the cache only while it belongs to the scope's owner and the session is still live.
 * The check and the read are one IndexedDB transaction, so a purge or a claim cannot run between
 * them. Returns `fallback` in every other case, so a caller never sees another user's rows.
 */
export async function readOwnedCache<T>(
  scope: SessionScope,
  tables: CachedTable[],
  read: () => Promise<T>,
  fallback: T
): Promise<T> {
  if (!scope.owner) return fallback;
  let result = fallback;
  await db.transaction('r', scopeOf(tables), async () => {
    if ((await db.keyValue.get(CACHE_OWNER))?.value !== scope.owner) return;
    result = await read();
  });
  return scope.live() ? result : fallback;
}

/**
 * Writes to the cache only while it belongs to the scope's owner, in the same IndexedDB
 * transaction as the check. A write for another user, after a purge, or for a session that has
 * ended is dropped. Returns whether it wrote.
 */
export async function writeOwnedCache(
  scope: SessionScope,
  tables: CachedTable[],
  write: () => Promise<unknown>
): Promise<boolean> {
  if (!scope.owner) return false;
  let written = false;
  await db.transaction('rw', scopeOf(tables), async () => {
    if ((await db.keyValue.get(CACHE_OWNER))?.value !== scope.owner) return;
    await write();
    written = true;
  });
  return written && scope.live();
}
