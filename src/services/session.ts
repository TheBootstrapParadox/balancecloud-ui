// The session epoch of this tab (see openspec/changes/bal-51-session-teardown/design.md).
// It changes when a session ends or a new sign-in starts. A same-user token refresh does not
// change it. Work started under one epoch must not write state once the epoch has changed.
let epoch = 0;

export const currentSessionEpoch = () => epoch;

export function endSessionEpoch(): void {
  epoch += 1;
}

/**
 * What a piece of work was started for: the user it belongs to, and the session it started in.
 * `live()` is false once that session has ended. A store calls it after every await and before
 * it writes state, or sends a change, so nothing of an ended session reaches the screen or the server.
 */
export interface SessionScope {
  readonly owner: string | undefined;
  live: () => boolean;
}

export function sessionScope(owner: string | null | undefined): SessionScope {
  const started = epoch;
  return { owner: owner ?? undefined, live: () => started === epoch };
}
