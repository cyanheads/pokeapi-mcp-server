/**
 * @fileoverview Category intersections, search pages and recovery for pokeapi_find_moves.
 * @module tests/tools/find-moves.tool
 */
import { JsonRpcErrorCode } from '@cyanheads/mcp-ts-core/errors';
import { createInMemoryStorage, runToolContract } from '@cyanheads/mcp-ts-core/testing';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { findMoves } from '@/mcp-server/tools/definitions/find-moves.tool.js';
import { initPokeApiService } from '@/services/pokeapi/pokeapi-service.js';
import { handlerHttp } from '../fixtures/handler-fixtures.js';

function move(name: string, id: number) {
  return { name, url: `https://pokeapi.co/api/v2/move/${id}/` };
}
const rush = move('shadow-rush', 10001);
const shock = move('thunder-shock', 84);
const bolt = move('thunderbolt', 85);
const zMove = move('gigavolt-havoc--special', 647);
const special = { moves: [zMove, bolt, shock, move('water-gun', 55)] };
const missing = new Response(null, { status: 404 });
const catalog = { count: 1, next: null, results: [{ name: 'special' }] };
let http: ReturnType<typeof handlerHttp>;
beforeEach(() => {
  http = handlerHttp({
    'type/electric': { moves: [zMove, bolt, move('thunder-punch', 9), shock] },
    'move-damage-class/special': special,
    'move-damage-class/3': special,
    'type/shadow': { moves: [rush, move('shadow-blast', 10002)] },
    'move-damage-class/physical': { moves: [rush, move('tackle', 33)] },
    'generation/generation-iii': { moves: [rush] },
    'generation/3': { moves: [rush] },
    'type/unknown': { moves: [] },
    'type/wrong': missing,
    'generation/wrong': missing,
    'move-damage-class/wrong': missing,
    'move-damage-class?limit=100': catalog,
    'generation?limit=100': missing,
    'type?limit=100': missing,
    'type/broken': new Response(null, { status: 503 }),
    'type/missing': {},
    'type/bad-url': { moves: [{ name: 'foo', url: 'invalid' }] },
    'type/zero-id': { moves: [move('foo', 0)] },
    'type/unsafe-id': { moves: [move('foo', Number.MAX_SAFE_INTEGER + 1)] },
    'type/bad-name': { moves: [move('', 4)] },
  });
  http.install();
  initPokeApiService({} as Parameters<typeof initPokeApiService>[0], createInMemoryStorage());
});
afterEach(() => http.restore());
async function search(input: Record<string, unknown>) {
  const result = await runToolContract(findMoves, input);
  return {
    data: result.structuredContent,
    text: result.content.map((b) => (b.type === 'text' ? b.text : '')).join('\n'),
  };
}
it('sorts by ID before paging and only reads supplied categories', async () => {
  const { data, text } = await search({ type: ' Electric ', damage_class: 'SPECIAL', limit: 2 });
  expect(data).toEqual({
    moves: [
      { id: 84, name: 'thunder-shock' },
      { id: 85, name: 'thunderbolt' },
    ],
    totalCount: 3,
    shown: 2,
    appliedFilters: { type: 'electric', damage_class: 'special', limit: 2, offset: 0 },
  });
  for (const fragment of [
    '84 — thunder-shock',
    '85 — thunderbolt',
    'Total matches:** 3',
    'Showing:** 2',
    '"type":"electric"',
    '"limit":2',
  ])
    expect(text).toContain(fragment);
  expect(http.calls.map((c) => new URL(c.request.url).pathname).sort()).toEqual([
    '/api/v2/move-damage-class/special',
    '/api/v2/type/electric',
  ]);
});
it.each(['Generation III', '3'])('keeps discontinuous IDs in %s', async (generation) => {
  const { data, text } = await search({ type: 'shadow', damage_class: 'physical', generation });
  expect(data).toMatchObject({
    moves: [{ id: 10001, name: 'shadow-rush' }],
    shown: 1,
    totalCount: 1,
  });
  expect(text).toContain('10001 — shadow-rush');
});
it('folds query tokens before pagination and preserves double hyphens', async () => {
  const { data, text } = await search({ damage_class: '3', query: '  Spécial   VOLT ', limit: 1 });
  expect(data).toMatchObject({
    moves: [{ id: 647, name: 'gigavolt-havoc--special' }],
    totalCount: 1,
    appliedFilters: { query: 'special volt' },
  });
  expect(text).toContain('gigavolt-havoc--special');
  expect(text).toContain('special volt');
  const page = await search({ type: 'electric', query: 'thunder', limit: 1, offset: 1 });
  expect(page.data).toMatchObject({ moves: [{ id: 84, name: 'thunder-shock' }], totalCount: 3 });
});
it.each([{}, { type: ' ', query: '...' }, { query: 'foo' }])(
  'requires categories without issuing a request for %j',
  async (input) => {
    const { data, text } = await search(input);
    expect(data).toEqual({
      moves: [],
      shown: 0,
      totalCount: 0,
      appliedFilters: { limit: 50, offset: 0 },
      notice: expect.stringContaining('Provide at least one'),
    });
    expect(text).toContain('Provide at least one');
    expect(http.calls).toHaveLength(0);
  },
);
it.each([
  [{ type: 'unknown' }, 0, 'No moves matched'],
  [{ type: 'electric', query: 'thunder water' }, 0, 'No moves matched'],
  [{ type: 'electric', offset: 4 }, 4, 'Offset 4'],
] as const)('explains empty pages for %j', async (input, totalCount, notice) => {
  const { data, text } = await search(input);
  expect(data).toMatchObject({
    moves: [],
    shown: 0,
    totalCount,
    notice: expect.stringContaining(notice),
  });
  expect(text).toContain(notice);
});
it.each(['type', 'generation', 'damage_class', 'query'])(
  'names invalid %s and supplies recovery',
  async (key) => {
    const { data, text } = await search(
      key === 'query' ? { type: 'electric', query: '...' } : { [key]: 'wrong' },
    );
    const hint = findMoves.errors![0]!.recovery;
    expect(data).toMatchObject({
      error: {
        code: JsonRpcErrorCode.ValidationError,
        data: { reason: 'invalid_filter', recovery: { hint } },
      },
    });
    expect(text).toContain(key);
    expect(text).toContain(hint);
    if (key === 'damage_class') expect(text).toContain('Valid names: special');
    else if (key === 'query') expect(http.calls).toHaveLength(0);
    else expect(text).toContain('could not be retrieved');
  },
);
it.each(['missing', 'bad-url', 'bad-name', 'broken', 'zero-id', 'unsafe-id'])(
  'reports an unavailable upstream list for %s',
  async (type) => {
    const { data } = await search({ type });
    expect(data).toMatchObject({ error: { code: JsonRpcErrorCode.ServiceUnavailable } });
  },
);
it.each([{ limit: 0 }, { offset: -1 }, { query: 'x'.repeat(101) }])('rejects %j', (input) => {
  expect(findMoves.input.safeParse(input).success).toBe(false);
});
