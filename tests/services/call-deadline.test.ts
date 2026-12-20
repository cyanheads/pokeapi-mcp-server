/**
 * @fileoverview Exercise the PokéAPI call budget through real handler, retry and body reads.
 * @module tests/services/call-deadline.test
 */
import { JsonRpcErrorCode } from '@cyanheads/mcp-ts-core/errors';
import {
  createInMemoryStorage,
  createMockContext,
  type FetchMockRoute,
} from '@cyanheads/mcp-ts-core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { pokemonResource } from '@/mcp-server/resources/definitions/pokemon.resource.js';
import { getMove } from '@/mcp-server/tools/definitions/get-move.tool.js';
import { getPokemon } from '@/mcp-server/tools/definitions/get-pokemon.tool.js';
import { initPokeApiService } from '@/services/pokeapi/pokeapi-service.js';
import { handlerHttp } from '../fixtures/handler-fixtures.js';

let http: ReturnType<typeof handlerHttp>;
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
  initPokeApiService({} as Parameters<typeof initPokeApiService>[0], createInMemoryStorage());
});
afterEach(() => {
  http.restore();
  vi.useRealTimers();
});

function serve(...routes: FetchMockRoute[]) {
  http = handlerHttp({}, routes);
  http.install();
}

/** Fall through to the captured record once the requested waits have been served. */
function limited(path: string, ...waitSeconds: number[]): FetchMockRoute {
  return {
    match: (request) => waitSeconds.length > 0 && request.url.endsWith(`/${path}`),
    respond: () =>
      new Response('Limited', {
        status: 429,
        headers: { 'Retry-After': String(waitSeconds.shift()) },
      }),
  };
}

function dossier(signal?: AbortSignal) {
  return getPokemon.handler(
    getPokemon.input.parse({ identifier: 'deoxys' }),
    createMockContext({ errors: getPokemon.errors, ...(signal && { signal }) }),
  );
}

/** Keep a response body open until the same signal that governs the request cancels it. */
function stalledBody(path: RegExp): FetchMockRoute {
  return {
    match: (request) => path.test(request.url),
    respond: ({ signal }) =>
      new Response(
        new ReadableStream({
          start(controller) {
            signal.addEventListener('abort', () => controller.error(signal.reason), { once: true });
          },
        }),
      ),
  };
}

describe('PokéAPI call deadline', () => {
  it.each(['tool', 'resource'])(
    'returns the 429 immediately when a later %s read cannot retry',
    async (surface) => {
      serve(
        limited('pokemon/deoxys', 22),
        limited('pokemon-species/deoxys', 22),
        limited('pokemon/deoxys-normal', 22),
      );
      const result =
        surface === 'tool'
          ? dossier()
          : pokemonResource.handler(
              { identifier: 'deoxys' },
              createMockContext({ errors: pokemonResource.errors }),
            );
      const failure = vi.fn();
      const pending = Promise.resolve(result).catch(failure);
      await vi.advanceTimersByTimeAsync(44_000);
      expect(failure).toHaveBeenCalledWith(
        expect.objectContaining({
          code: JsonRpcErrorCode.RateLimited,
          data: expect.objectContaining({ retryAfter: '22' }),
        }),
      );
      await pending;
      expect(http.calls).toHaveLength(5);
    },
  );

  it('cuts off every stalled body in parallel enrichment under the original deadline', async () => {
    serve(limited('pokemon/bulbasaur', 24, 25), stalledBody(/\/(?:ability|evolution-chain)\//));
    const failure = vi.fn();
    const pending = Promise.resolve(
      getPokemon.handler(
        getPokemon.input.parse({ identifier: 'bulbasaur' }),
        createMockContext({ errors: getPokemon.errors }),
      ),
    ).catch(failure);
    await vi.advanceTimersByTimeAsync(49_999);
    const reads = http.calls.filter(({ request }) =>
      /\/(?:ability|evolution-chain)\//.test(request.url),
    );
    expect(reads).toHaveLength(3);
    expect(failure).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(failure).toHaveBeenCalledWith(
      expect.objectContaining({ code: JsonRpcErrorCode.Timeout }),
    );
    await pending;
    expect(reads.every(({ request }) => request.signal.aborted)).toBe(true);
  });

  it.each([false, true])(
    'keeps machine reads inside both budgets (near call deadline: %s)',
    async (late) => {
      serve(...(late ? [limited('move/earthquake', 24, 25)] : []), stalledBody(/\/machine\//));
      const failure = vi.fn();
      const pending = Promise.resolve(
        getMove.handler(
          getMove.input.parse({ identifier: 'earthquake' }),
          createMockContext({ errors: getMove.errors }),
        ),
      ).catch(failure);
      await vi.advanceTimersByTimeAsync(late ? 50_000 : 3_000);
      expect(http.calls.filter(({ request }) => request.url.includes('/machine/'))).toHaveLength(8);
      if (late) {
        expect(failure).toHaveBeenCalledWith(
          expect.objectContaining({ code: JsonRpcErrorCode.Timeout }),
        );
        await pending;
      } else {
        expect(await pending).toMatchObject({
          notices: [expect.stringContaining('3-second budget')],
        });
        expect(failure).not.toHaveBeenCalled();
      }
    },
  );
  it('honors all waits that fit across a miss, species and default variety', async () => {
    serve(
      limited('pokemon/deoxys', 24),
      limited('pokemon-species/deoxys', 24),
      limited('pokemon/deoxys-normal', 1),
    );
    const result = dossier();
    await vi.advanceTimersByTimeAsync(49_000);
    expect(await result).toMatchObject({ name: 'deoxys-normal', resolvedFromSpecies: 'deoxys' });
    expect(
      http.calls.filter(({ request }) => request.url.endsWith('/pokemon/deoxys-normal')),
    ).toHaveLength(2);
  });

  it('keeps caller cancellation during backoff and sends no retry', async () => {
    const controller = new AbortController();
    serve(limited('pokemon/deoxys', 22));
    const result = dossier(controller.signal);
    await vi.advanceTimersByTimeAsync(1_000);
    controller.abort();
    await expect(result).rejects.toBe(controller.signal.reason);
    expect(http.calls).toHaveLength(1);
  });
});
