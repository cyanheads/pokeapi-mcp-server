/**
 * @fileoverview Identifier normalization, rejection, and declared-reason contracts for lookup surfaces.
 * @module tests/tools/identifier-contracts.test
 */

import { JsonRpcErrorCode } from '@cyanheads/mcp-ts-core/errors';
import {
  createFetchMock,
  createInMemoryStorage,
  createMockContext,
  runToolContract,
} from '@cyanheads/mcp-ts-core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { pokemonResource } from '@/mcp-server/resources/definitions/pokemon.resource.js';
import { typeResource } from '@/mcp-server/resources/definitions/type.resource.js';
import { findPokemon } from '@/mcp-server/tools/definitions/find-pokemon.tool.js';
import { getAbility } from '@/mcp-server/tools/definitions/get-ability.tool.js';
import { getItem } from '@/mcp-server/tools/definitions/get-item.tool.js';
import { getMove } from '@/mcp-server/tools/definitions/get-move.tool.js';
import { getNature } from '@/mcp-server/tools/definitions/get-nature.tool.js';
import { getPokemon } from '@/mcp-server/tools/definitions/get-pokemon.tool.js';
import { getTypeMatchups } from '@/mcp-server/tools/definitions/get-type-matchups.tool.js';
import { MAX_IDENTIFIER_LENGTH } from '@/services/pokeapi/identifiers.js';
import { initPokeApiService } from '@/services/pokeapi/pokeapi-service.js';
import { handlerHttp } from '../fixtures/handler-fixtures.js';

const BASE = 'https://pokeapi.co/api/v2';
const OVERLONG = 'a'.repeat(MAX_IDENTIFIER_LENGTH + 1);
/** A lone UTF-16 surrogate has no URL encoding. */
const UNENCODABLE = 'pika\uD800chu';
const REJECTED = [
  '   ',
  '.',
  '..',
  ' .. ',
  OVERLONG,
  UNENCODABLE,
  '25.0',
  '6:5',
  "'25'",
  '-1',
  '0',
  '#000',
  '+1',
];

type ToolResult = Awaited<ReturnType<typeof runToolContract>>;

function recoveryOf(
  errors: readonly { reason: string; recovery: string }[] | undefined,
  reason: string,
): string {
  const entry = errors?.find((candidate) => candidate.reason === reason);
  if (!entry) throw new Error(`No ${reason} contract declared`);
  return entry.recovery;
}

/** Every tool that resolves one identifier, with the upstream paths a miss requests in order. */
const LOOKUPS = [
  {
    name: 'pokeapi_get_pokemon',
    run: (identifier: string) => runToolContract(getPokemon, { identifier }),
    paths: ['pokemon', 'pokemon-species'],
    recovery: recoveryOf(getPokemon.errors, 'not_found'),
  },
  {
    name: 'pokeapi_get_ability',
    run: (identifier: string) => runToolContract(getAbility, { identifier }),
    paths: ['ability'],
    recovery: recoveryOf(getAbility.errors, 'not_found'),
  },
  {
    name: 'pokeapi_get_item',
    run: (identifier: string) => runToolContract(getItem, { identifier }),
    paths: ['item'],
    recovery: recoveryOf(getItem.errors, 'not_found'),
  },
  {
    name: 'pokeapi_get_move',
    run: (identifier: string) => runToolContract(getMove, { identifier }),
    paths: ['move'],
    recovery: recoveryOf(getMove.errors, 'not_found'),
  },
  {
    name: 'pokeapi_get_nature',
    run: (identifier: string) => runToolContract(getNature, { identifier }),
    paths: ['nature'],
    recovery: recoveryOf(getNature.errors, 'not_found'),
  },
  {
    name: 'pokeapi_get_type_matchups (type)',
    run: (identifier: string) => runToolContract(getTypeMatchups, { type: identifier }),
    paths: ['type'],
    recovery: recoveryOf(getTypeMatchups.errors, 'not_found'),
    // Whitespace, "/", ",", and "+" separate two types, so one-name cases avoid them.
    invented: ' Missing-Type-Value ',
    noncanonical: 'a?b',
  },
  {
    name: 'pokeapi_get_type_matchups (pokemon)',
    run: (identifier: string) => runToolContract(getTypeMatchups, { pokemon: identifier }),
    paths: ['pokemon', 'pokemon-species'],
    recovery: recoveryOf(getTypeMatchups.errors, 'not_found'),
  },
];

const RESOURCES = [
  {
    name: 'pokeapi://pokemon/{identifier}',
    read: (identifier: string) =>
      pokemonResource.handler(
        { identifier },
        createMockContext({ errors: pokemonResource.errors }),
      ),
    paths: ['pokemon', 'pokemon-species'],
  },
  {
    name: 'pokeapi://type/{typeName}',
    read: (typeName: string) =>
      typeResource.handler({ typeName }, createMockContext({ errors: typeResource.errors })),
    paths: ['type'],
  },
];

function notFoundHttp() {
  return createFetchMock([
    {
      match: /^https:\/\/pokeapi\.co\/api\/v2\//,
      respond: () => new Response('Not Found', { status: 404 }),
    },
  ]);
}

function textOf(result: ToolResult) {
  return result.content
    .filter((block) => block.type === 'text')
    .map((block) => block.text)
    .join('\n');
}

function expectDeclared(result: ToolResult, code: JsonRpcErrorCode, reason: string, hint: string) {
  expect(result.isError).toBe(true);
  expect(result.structuredContent).toMatchObject({
    error: { code, data: { reason, recovery: { hint } } },
  });
  expect(textOf(result)).toContain(hint);
  expect(JSON.stringify(result)).not.toContain('pokeapi/');
}

beforeEach(() => {
  initPokeApiService({} as Parameters<typeof initPokeApiService>[0], createInMemoryStorage());
});

describe('lookup tools', () => {
  it.each(LOOKUPS)('$name returns not_found for an invented canonical name', async (lookup) => {
    const http = notFoundHttp();
    http.install();
    try {
      const result = await lookup.run(lookup.invented ?? ' Missing Type Value ');
      expect(http.calls.map((call) => call.request.url)).toEqual(
        lookup.paths.map((path) => `${BASE}/${path}/missing-type-value`),
      );
      expectDeclared(result, JsonRpcErrorCode.NotFound, 'not_found', lookup.recovery);
    } finally {
      http.restore();
    }
  });

  it.each(['a?b=c#d', 'A%2Fb', '../type/fire'])(
    'pokeapi_get_ability rejects %j locally',
    async (identifier) => {
      const http = notFoundHttp();
      http.install();
      try {
        const result = await runToolContract(getAbility, { identifier });
        expect(http.calls).toHaveLength(0);
        expectDeclared(
          result,
          JsonRpcErrorCode.NotFound,
          'not_found',
          recoveryOf(getAbility.errors, 'not_found'),
        );
      } finally {
        http.restore();
      }
    },
  );

  it.each(LOOKUPS)(
    '$name rejects blank, dot, overlong, and unencodable identifiers without a request',
    async (lookup) => {
      const http = notFoundHttp();
      http.install();
      try {
        for (const identifier of REJECTED) {
          expectDeclared(
            await lookup.run(identifier),
            JsonRpcErrorCode.NotFound,
            'not_found',
            lookup.recovery,
          );
        }
        expect(http.calls).toHaveLength(0);
      } finally {
        http.restore();
      }
    },
  );

  it('rejects an empty identifier without a request where the identifier is required', async () => {
    const http = notFoundHttp();
    http.install();
    try {
      for (const lookup of LOOKUPS.slice(0, 4)) {
        expectDeclared(
          await lookup.run(''),
          JsonRpcErrorCode.NotFound,
          'not_found',
          lookup.recovery,
        );
      }
      expect(http.calls).toHaveLength(0);
    } finally {
      http.restore();
    }
  });

  it('returns the canonical record for a display spelling', async () => {
    const http = createFetchMock([
      {
        match: (request) => request.url === `${BASE}/nature/hardy`,
        respond: () => Response.json({ id: 1, name: 'hardy' }),
      },
    ]);
    http.install();
    try {
      const result = await runToolContract(getNature, { identifier: ' Hárdy ' });
      expect(result.isError).not.toBe(true);
      expect(result.structuredContent).toMatchObject({
        isListAll: false,
        natures: [{ id: 1, name: 'hardy' }],
      });
      expect(textOf(result)).toContain('hardy');
      expect(http.calls).toHaveLength(1);
    } finally {
      http.restore();
    }
  });
});

describe('resources', () => {
  it.each(RESOURCES)('$name requests the canonical ID', async (entry) => {
    const http = notFoundHttp();
    http.install();
    try {
      await expect(entry.read('#0025')).rejects.toMatchObject({ data: { reason: 'not_found' } });
      expect(http.calls.map(({ request }) => request.url)).toEqual([
        `${BASE}/${entry.paths[0]}/25`,
      ]);
    } finally {
      http.restore();
    }
  });
  it.each(RESOURCES)('$name returns not_found for an invented canonical name', async (entry) => {
    const http = notFoundHttp();
    http.install();
    try {
      await expect(entry.read(' Missing Type Value ')).rejects.toMatchObject({
        code: JsonRpcErrorCode.NotFound,
        data: { reason: 'not_found' },
      });
      expect(http.calls.map((call) => call.request.url)).toEqual(
        entry.paths.map((path) => `${BASE}/${path}/missing-type-value`),
      );
    } finally {
      http.restore();
    }
  });

  it.each(RESOURCES)(
    '$name rejects blank, dot, overlong, and unencodable identifiers without a request',
    async (entry) => {
      const http = notFoundHttp();
      http.install();
      try {
        for (const identifier of ['', ...REJECTED]) {
          await expect(entry.read(identifier)).rejects.toMatchObject({
            code: JsonRpcErrorCode.NotFound,
            data: { reason: 'not_found' },
          });
        }
        expect(http.calls).toHaveLength(0);
      } finally {
        http.restore();
      }
    },
  );
});

describe('noncanonical identifiers and upstream error classification', () => {
  it.each(LOOKUPS)('$name returns not_found without a request', async (lookup) => {
    const http = notFoundHttp();
    http.install();
    try {
      const result = await lookup.run(lookup.noncanonical ?? 'a/b');
      expectDeclared(result, JsonRpcErrorCode.NotFound, 'not_found', lookup.recovery);
      expect(JSON.stringify(result)).not.toContain('Fetch failed');
      expect(http.calls).toHaveLength(0);
    } finally {
      http.restore();
    }
  });

  it.each(RESOURCES)('$name fails as not_found', async (entry) => {
    const http = notFoundHttp();
    http.install();
    try {
      await expect(entry.read('a/b')).rejects.toMatchObject({
        code: JsonRpcErrorCode.NotFound,
        data: { reason: 'not_found' },
      });
      expect(http.calls).toHaveLength(0);
    } finally {
      http.restore();
    }
  });

  it.each([
    ['type', 'type'],
    ['generation', 'generation'],
    ['pokedex', 'pokedex'],
    ['egg_group', 'egg-group'],
  ])(
    'pokeapi_find_pokemon only fetches the catalog for a noncanonical %s filter',
    async (key, resource) => {
      const http = notFoundHttp();
      http.install();
      try {
        expectDeclared(
          await runToolContract(findPokemon, { [key]: 'a/b' }),
          JsonRpcErrorCode.ValidationError,
          'invalid_filter',
          recoveryOf(findPokemon.errors, 'invalid_filter'),
        );
        expect(http.calls.map(({ request }) => request.url)).toEqual([
          `${BASE}/${resource}?limit=100`,
        ]);
      } finally {
        http.restore();
      }
    },
  );

  it.each([
    [400, JsonRpcErrorCode.InvalidParams],
    [403, JsonRpcErrorCode.Forbidden],
  ])('preserves canonical upstream HTTP %d as an operational failure', async (status, code) => {
    const http = createFetchMock([
      {
        match: `${BASE}/ability/levitate`,
        respond: () => new Response('Upstream error', { status }),
      },
    ]);
    http.install();
    try {
      const result = await runToolContract(getAbility, { identifier: 'levitate' });
      expect(result.isError).toBe(true);
      expect(result.structuredContent).toMatchObject({
        error: { code },
      });
      expect(result.structuredContent).not.toMatchObject({
        error: { data: { reason: 'not_found' } },
      });
    } finally {
      http.restore();
    }
  });

  it('reports a 2xx body that is not JSON as an upstream failure, not caller input', async () => {
    vi.useFakeTimers();
    const http = createFetchMock([
      {
        match: `${BASE}/ability/levitate`,
        respond: () =>
          new Response('error code: 1015', { headers: { 'Content-Type': 'text/plain' } }),
      },
    ]);
    http.install();
    try {
      const pending = runToolContract(getAbility, { identifier: 'levitate' });
      await vi.runAllTimersAsync();
      const result = await pending;
      expect(result.isError).toBe(true);
      expect(result.structuredContent).toMatchObject({
        error: { code: JsonRpcErrorCode.ServiceUnavailable },
      });
    } finally {
      http.restore();
      vi.useRealTimers();
    }
  });
  it('answers once a body that is not JSON clears on retry', async () => {
    vi.useFakeTimers();
    let served = false;
    const http = handlerHttp({}, [
      {
        match: (request) => !served && request.url === `${BASE}/ability/overgrow`,
        respond: () => {
          served = true;
          return new Response('error code: 1015', { headers: { 'Content-Type': 'text/plain' } });
        },
      },
    ]);
    http.install();
    try {
      const pending = runToolContract(getAbility, { identifier: 'overgrow' });
      await vi.runAllTimersAsync();
      const result = await pending;
      expect(result.isError).toBeFalsy();
      expect(result.structuredContent).toMatchObject({ name: 'overgrow' });
      expect(http.calls).toHaveLength(2);
    } finally {
      http.restore();
      vi.useRealTimers();
    }
  });
});

describe('pokeapi_find_pokemon category filters', () => {
  it.each([
    ['Mr. Mime', 'mr mime', 'mr-mime'],
    ['Flabébé', 'flabebe', 'flabebe'],
    ['Farfetch’d', 'farfetchd', 'farfetchd'],
    ['Nidoran♀', 'nidoran-f', 'nidoran-f'],
    ['Type: Null', 'type null', 'type-null'],
    ['... 01', '01', 'form-01'],
  ] as const)('folds %s and echoes the applied tokens', async (query, folded, name) => {
    const http = handlerHttp({
      'generation/1': {
        pokemon_species: [name, 'form-1'].map((n, i) => ({
          name: n,
          url: `${BASE}/pokemon-species/${i + 1}/`,
        })),
      },
    });
    http.install();
    try {
      const result = await runToolContract(findPokemon, { generation: '#001', query });
      expect(result.structuredContent).toMatchObject({
        pokemon: [{ name }],
        appliedFilters: { query: folded, generation: '1' },
      });
      expect(textOf(result)).toContain(name);
      expect(textOf(result)).toContain(folded);
    } finally {
      http.restore();
    }
  });
  it('rejects empty folded tokens only with a category', async () => {
    const result = await runToolContract(findPokemon, { type: 'dragon', query: '...' });
    expectDeclared(
      result,
      JsonRpcErrorCode.ValidationError,
      'invalid_filter',
      recoveryOf(findPokemon.errors, 'invalid_filter'),
    );
    expect(textOf(result)).toContain('query');
    expect(textOf(await runToolContract(findPokemon, { query: '...' }))).toContain('No category');
  });
  it('rejects malformed second type and generation without reading either record', async () => {
    const http = handlerHttp();
    http.install();
    try {
      for (const [input, reason, code] of [
        [{ type: 'water/1.0' }, 'not_found', JsonRpcErrorCode.NotFound],
        [{ type: 'water/+10' }, 'not_found', JsonRpcErrorCode.NotFound],
        [{ type: 'fire', generation: '1.0' }, 'invalid_generation', JsonRpcErrorCode.InvalidParams],
      ] as const) {
        expectDeclared(
          await runToolContract(getTypeMatchups, input),
          code,
          reason,
          recoveryOf(getTypeMatchups.errors, reason),
        );
      }
      expect(http.calls.some(({ request }) => request.url.endsWith('/10'))).toBe(false);
    } finally {
      http.restore();
    }
  });
  it.each([
    ['type', 'type'],
    ['generation', 'generation'],
    ['pokedex', 'pokedex'],
    ['egg_group', 'egg-group'],
  ] as const)(
    'rejects a dot, overlong, or unencodable %s filter without a record request',
    async (key, resource) => {
      const http = notFoundHttp();
      http.install();
      try {
        const values = ['.', '..', ' .. ', OVERLONG, UNENCODABLE, '1.0', '1,000'];
        for (const value of values) {
          expectDeclared(
            await runToolContract(findPokemon, { [key]: value }),
            JsonRpcErrorCode.ValidationError,
            'invalid_filter',
            recoveryOf(findPokemon.errors, 'invalid_filter'),
          );
        }
        expect(http.calls.map(({ request }) => request.url)).toEqual(
          Array(values.length).fill(`${BASE}/${resource}?limit=100`),
        );
      } finally {
        http.restore();
      }
    },
  );

  it('fails the whole call on one rejected filter before fetching the valid ones after it', async () => {
    const http = notFoundHttp();
    http.install();
    try {
      expectDeclared(
        await runToolContract(findPokemon, { generation: '..', egg_group: 'monster' }),
        JsonRpcErrorCode.ValidationError,
        'invalid_filter',
        recoveryOf(findPokemon.errors, 'invalid_filter'),
      );
      expect(http.calls.map(({ request }) => request.url)).toEqual([
        `${BASE}/generation?limit=100`,
      ]);
    } finally {
      http.restore();
    }
  });
});

/** Every tool that takes version_group, with its record and the rows that group selects. */
const SCOPED = [
  {
    name: 'pokeapi_get_pokemon',
    run: (version_group?: string) =>
      runToolContract(getPokemon, { identifier: 'charmander', version_group }),
    selected: { moves: Array(3).fill({ versionGroup: 'scarlet-violet' }) },
    recovery: recoveryOf(getPokemon.errors, 'invalid_version_group'),
  },
  {
    name: 'pokeapi_get_item',
    run: (version_group?: string) =>
      runToolContract(getItem, { identifier: 'tm25', version_group }),
    selected: { machines: [{ versionGroup: 'scarlet-violet', move: 'facade' }] },
    recovery: recoveryOf(getItem.errors, 'invalid_version_group'),
  },
  {
    name: 'pokeapi_get_move',
    run: (version_group?: string) =>
      runToolContract(getMove, { identifier: 'earthquake', version_group }),
    selected: { machines: [{ versionGroup: 'scarlet-violet', item: 'tm149' }] },
    recovery: recoveryOf(getMove.errors, 'invalid_version_group'),
  },
];

describe('version_group', () => {
  it.each(SCOPED)('$name treats blank groups as omitted', async (scoped) => {
    const http = handlerHttp();
    http.install();
    try {
      const baseline = await scoped.run();
      for (const blank of ['', '  ']) {
        const result = await scoped.run(blank);
        expect(result.isError).toBeFalsy();
        expect(result.structuredContent).toEqual(baseline.structuredContent);
        expect(result.content).toEqual(baseline.content);
      }
    } finally {
      http.restore();
    }
  });
  it.each([true, false])('preserves include_moves=%s with blank group', async (include_moves) => {
    const http = handlerHttp();
    http.install();
    try {
      const input = { identifier: 'charmander', include_moves };
      const baseline = await runToolContract(getPokemon, input);
      expect(baseline.isError).toBeFalsy();
      for (const version_group of ['', '  ']) {
        const result = await runToolContract(getPokemon, { ...input, version_group });
        expect(result.structuredContent).toEqual(baseline.structuredContent);
        expect(result.content).toEqual(baseline.content);
      }
    } finally {
      http.restore();
    }
  });
  const catalog = {
    'version-group/legends-z-a': new Response('Missing', { status: 404 }),
    'version-group/scarletviolet': new Response('Missing', { status: 404 }),
    'version-group?limit=100': { count: 3, next: 'more', results: [{ name: 'scarlet-violet' }] },
    'version-group?limit=100&offset=1': {
      count: 3,
      next: null,
      results: [{ name: 'legends-za' }, { name: 'lets-go-pikachu-lets-go-eevee' }],
    },
  };
  it.each(SCOPED)(
    '$name selects represented aliases and reports absent groups by canonical name',
    async (scoped) => {
      const http = handlerHttp(catalog);
      http.install();
      try {
        expect((await scoped.run('ScarletViolet')).structuredContent).toMatchObject(
          scoped.selected,
        );
        for (const [title, slug] of [
          ['Legends: Z-A', 'legends-za'],
          ['Let’s Go, Pikachu! Let’s Go, Eevee!', 'lets-go-pikachu-lets-go-eevee'],
        ] as const) {
          const result = await scoped.run(title);
          const za = slug === 'legends-za';
          const expected =
            scoped.name === 'pokeapi_get_pokemon'
              ? { moves: [], notices: expect.arrayContaining([expect.stringContaining(slug)]) }
              : {
                  machines: [
                    {
                      versionGroup: slug,
                      ...(scoped.name === 'pokeapi_get_item'
                        ? { move: za ? 'crunch' : 'waterfall' }
                        : { item: za ? 'tm69' : 'tm41' }),
                    },
                  ],
                };
          expect(result.structuredContent).toMatchObject(expected);
          expect(textOf(result)).toContain(slug);
        }
        const miss = await scoped.run('unknown-group');
        for (const name of ['scarlet-violet', 'legends-za', 'lets-go-pikachu-lets-go-eevee']) {
          expect(JSON.stringify(miss.structuredContent)).toContain(name);
          expect(textOf(miss)).toContain(name);
        }
      } finally {
        http.restore();
      }
    },
  );
  it('does not guess between groups with the same title key', async () => {
    const http = handlerHttp({
      ...catalog,
      'version-group?limit=100': {
        count: 2,
        next: null,
        results: [{ name: 'legends-za' }, { name: 'legendsz-a' }],
      },
    });
    http.install();
    try {
      const result = await runToolContract(getItem, {
        identifier: 'tm25',
        version_group: 'Legends: Z-A',
      });
      expectDeclared(
        result,
        JsonRpcErrorCode.InvalidParams,
        'invalid_version_group',
        recoveryOf(getItem.errors, 'invalid_version_group'),
      );
      expect(textOf(result)).toContain('legends-za, legendsz-a');
    } finally {
      http.restore();
    }
  });
  it('distinguishes an unavailable catalog from independently invalid input', async () => {
    const http = handlerHttp({
      ...catalog,
      'version-group?limit=100&offset=1': new Response('unavailable', { status: 404 }),
    });
    http.install();
    try {
      const run = (version_group: string) =>
        runToolContract(getItem, { identifier: 'tm25', version_group });
      const invalid = await run('25');
      expectDeclared(
        invalid,
        JsonRpcErrorCode.InvalidParams,
        'invalid_version_group',
        recoveryOf(getItem.errors, 'invalid_version_group'),
      );
      expect(textOf(invalid)).toContain('could not be retrieved');
      const unresolved = await run('Legends: Z-A');
      expect(unresolved.structuredContent).toMatchObject({
        error: { code: JsonRpcErrorCode.ServiceUnavailable },
      });
      expect(textOf(unresolved)).toContain('could not list');
    } finally {
      http.restore();
    }
  });
  it('propagates cancellation during group discovery', async () => {
    const caller = new AbortController();
    const http = handlerHttp(catalog, [
      {
        match: `${BASE}/version-group?limit=100&offset=1`,
        respond: () => {
          caller.abort();
          throw new DOMException('Cancelled', 'AbortError');
        },
      },
    ]);
    http.install();
    try {
      const result = await runToolContract(
        getItem,
        { identifier: 'tm25', version_group: '25' },
        { context: { signal: caller.signal } },
      );
      expect(result.structuredContent).toMatchObject({
        error: { code: JsonRpcErrorCode.RequestCancelled },
      });
      expect(textOf(result)).toMatch(/cancel|abort/i);
    } finally {
      http.restore();
    }
  });
  it.each(SCOPED)('$name skips the catalog for represented groups', async (scoped) => {
    const http = handlerHttp();
    http.install();
    try {
      for (const group of ['scarlet-violet', 'scarlet_violet']) {
        const result = await scoped.run(group);
        expect(result.structuredContent).toMatchObject(scoped.selected);
        expect(textOf(result)).toContain('scarlet-violet');
      }
      expect(http.calls.some(({ request }) => request.url.includes('/version-group'))).toBe(false);
    } finally {
      http.restore();
    }
  });
  const groupReads = (http: ReturnType<typeof handlerHttp>) =>
    http.calls.filter(({ request }) => new URL(request.url).pathname.includes('/version-group/'));

  it.each(SCOPED)('$name reads a display spelling as its canonical group', async (scoped) => {
    const http = handlerHttp();
    http.install();
    try {
      const result = await scoped.run(' Scarlet Violet ');
      expect(result.isError).not.toBe(true);
      expect(result.structuredContent).toMatchObject(scoped.selected);
      expect(groupReads(http)).toHaveLength(0);
    } finally {
      http.restore();
    }
  });

  it.each(SCOPED)(
    '$name rejects an ID, noncanonical, overlong, or unencodable group without reading it',
    async (scoped) => {
      const http = handlerHttp();
      http.install();
      try {
        for (const group of ['25', 'a/b', '..', '#25', OVERLONG, UNENCODABLE]) {
          expectDeclared(
            await scoped.run(group),
            JsonRpcErrorCode.InvalidParams,
            'invalid_version_group',
            scoped.recovery,
          );
        }
        expect(groupReads(http)).toHaveLength(0);
      } finally {
        http.restore();
      }
    },
  );

  it.each(SCOPED)('$name reports a group PokéAPI does not list', async (scoped) => {
    const http = handlerHttp();
    http.install();
    try {
      expectDeclared(
        await scoped.run('unknown-group'),
        JsonRpcErrorCode.InvalidParams,
        'invalid_version_group',
        scoped.recovery,
      );
      expect(groupReads(http).map(({ request }) => request.url)).toEqual([
        `${BASE}/version-group/unknown-group`,
      ]);
    } finally {
      http.restore();
    }
  });

  it.each(SCOPED)(
    '$name reports a version-group body that is not JSON as an upstream failure',
    async (scoped) => {
      const http = handlerHttp({
        'version-group/unknown-group': new Response('<!DOCTYPE html><html>Bad gateway</html>', {
          headers: { 'Content-Type': 'text/html' },
        }),
      });
      http.install();
      try {
        const result = await scoped.run('unknown-group');
        expect(result.isError).toBe(true);
        expect(result.structuredContent).toMatchObject({
          error: { code: JsonRpcErrorCode.ServiceUnavailable },
        });
      } finally {
        http.restore();
      }
    },
  );
});
