// Mock HTTP server for API tests. No test reaches a real backend: a request
// without a handler fails the test that made it, even if the code under test
// swallows the error.
import { setupServer } from 'msw/node';
import { http, HttpResponse, type JsonBodyType } from 'msw';
import {
  afterAll, afterEach, beforeAll, expect
} from 'vitest';

export const HOST = 'http://api.test';
export const BASE = `${HOST}/api/v1`;

export const server = setupServer();

let unhandled: string[] = [];
export let requests: { method: string; url: URL; headers: Headers; body: unknown }[] = [];

server.events.on('request:unhandled', ({ request }) => {
  unhandled.push(`${request.method} ${request.url}`);
});

// Reading a body takes a moment, and event listeners are not awaited: the handler waits.
const bodyReads = new Map<string, Promise<void>>();

server.events.on('request:start', ({ request, requestId }) => {
  const entry = {
    method: request.method,
    url: new URL(request.url),
    headers: request.headers,
    body: undefined as unknown
  };
  requests.push(entry);
  bodyReads.set(requestId, request.clone().text().then((text) => {
    entry.body = text ? JSON.parse(text) : undefined;
  }));
});

/** Returns the unhandled requests seen so far and forgets them. */
export function takeUnhandled() {
  const seen = unhandled;
  unhandled = [];
  return seen;
}

export function useApiServer() {
  beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
  afterEach(async () => {
    // Requests a finished test left running (a refresh, a cache read) are still answered by the
    // handlers of that test, not the next one's. Let them finish before the handlers go.
    for (let i = 0; i < 40; i += 1) {
      // eslint-disable-next-line no-await-in-loop
      await new Promise((resolve) => { setTimeout(resolve, 0); });
    }
    server.resetHandlers();
    requests = [];
    expect(takeUnhandled(), 'requests with no mock').toEqual([]);
  });
  afterAll(() => server.close());
}

type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';

/** Answer `method path` with a status and body. Paths are relative to the API base unless absolute. */
export function reply(method: Method, path: string, body: JsonBodyType = {}, status = 200) {
  const url = path.startsWith('http') ? path : `${BASE}/${path.replace(/^\//, '')}`;
  server.use(http[method](url, async ({ requestId }) => {
    await bodyReads.get(requestId);
    return HttpResponse.json(body, { status });
  }));
}

/** Fail `method path` the way a dropped connection does: no response at all. */
export function networkError(method: Method, path: string) {
  const url = path.startsWith('http') ? path : `${BASE}/${path.replace(/^\//, '')}`;
  server.use(http[method](url, () => HttpResponse.error()));
}
