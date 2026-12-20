/**
 * @fileoverview Tests for pokeapi://pokemon/{identifier} resource.
 * @module tests/resources/pokemon.resource.test
 */

import { McpError } from '@cyanheads/mcp-ts-core/errors';
import { createInMemoryStorage, createMockContext } from '@cyanheads/mcp-ts-core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { pokemonResource } from '@/mcp-server/resources/definitions/pokemon.resource.js';
import { getPokemon } from '@/mcp-server/tools/definitions/get-pokemon.tool.js';
import { initPokeApiService } from '@/services/pokeapi/pokeapi-service.js';
import { handlerHttp } from '../fixtures/handler-fixtures.js';

const mockAppConfig = {} as Parameters<typeof initPokeApiService>[0];
const mockStorage = createInMemoryStorage();
let http: ReturnType<typeof handlerHttp>;
afterEach(() => http.restore());

describe('pokemonResource', () => {
  beforeEach(() => {
    http = handlerHttp();
    http.install();
    initPokeApiService(mockAppConfig, mockStorage);
  });

  it('returns Pokémon dossier for a valid name', async () => {
    const ctx = createMockContext({ errors: pokemonResource.errors, tenantId: 'test-tenant' });
    const params = pokemonResource.params!.parse({ identifier: 'pikachu' });
    const result = await pokemonResource.handler(params, ctx);

    expect(result).toHaveProperty('id', 25);
    expect(result).toHaveProperty('name', 'pikachu');
    expect(result).toHaveProperty('flavorTextVersion', 'shield');
    expect((result as Record<string, unknown>).types).toBeInstanceOf(Array);
    expect((result as Record<string, unknown>).stats).toBeInstanceOf(Array);
  }, 15000);

  it('carries the same past typing, abilities, and stats as pokeapi_get_pokemon', async () => {
    const ctx = createMockContext({ errors: pokemonResource.errors });
    const resource = getPokemon.output.parse(
      await pokemonResource.handler({ identifier: 'clefairy' }, ctx),
    );
    const tool = await getPokemon.handler(
      getPokemon.input.parse({ identifier: 'clefairy' }),
      createMockContext({ errors: getPokemon.errors }),
    );
    expect(resource).toEqual(tool);
    expect(http.calls.map(({ request }) => new URL(request.url).pathname)).toContain(
      '/api/v2/ability/overgrow',
    );
    expect(resource).toMatchObject({
      sections: [
        'stats',
        'breeding',
        'dex',
        'history',
        'abilities',
        'evolution',
        'sprites',
        'varieties',
        'heldItems',
      ],
      heldItems: null,
      pastTypes: [{ throughGeneration: 'generation-v', types: ['normal'] }],
      pastStats: [
        {
          throughGeneration: 'generation-i',
          stats: [{ name: 'special', baseStat: 60, effort: 0 }],
        },
      ],
    });
    for (const field of ['pastTypes', 'pastAbilities', 'pastStats'] as const) {
      expect(resource[field]).toEqual(tool[field]);
    }
  });

  it('returns Pokémon dossier by PokéAPI Pokémon-record ID', async () => {
    const ctx = createMockContext({ errors: pokemonResource.errors, tenantId: 'test-tenant' });
    const params = pokemonResource.params!.parse({ identifier: '1' });
    const result = await pokemonResource.handler(params, ctx);

    expect(result).toHaveProperty('id', 1);
    expect(result).toHaveProperty('name', 'bulbasaur');
    expect(result).toMatchObject({ speciesId: 1, isBaby: false });
  }, 15000);

  it('does not include moves (resource returns dossier without move details)', async () => {
    const ctx = createMockContext({ errors: pokemonResource.errors, tenantId: 'test-tenant' });
    const params = pokemonResource.params!.parse({ identifier: 'bulbasaur' });
    const result = await pokemonResource.handler(params, ctx);

    // moves should be empty array (include_moves = false)
    const moves = (result as Record<string, unknown>).moves as unknown[];
    expect(moves).toHaveLength(0);
    // moveCount should still be populated
    expect(typeof (result as Record<string, unknown>).moveCount).toBe('number');
  }, 15000);

  it('throws not_found for unknown identifier (HTTP 404 with empty body)', async () => {
    const ctx = createMockContext({ errors: pokemonResource.errors, tenantId: 'test-tenant' });
    const params = pokemonResource.params!.parse({ identifier: 'totally-fake-pokemon-xyz-abc' });
    await expect(pokemonResource.handler(params, ctx)).rejects.toThrow(McpError);
  }, 15000);

  it('lists static sample resources', async () => {
    const listing = await pokemonResource.list!(
      {} as Parameters<NonNullable<typeof pokemonResource.list>>[0],
    );
    expect(listing.resources).toBeInstanceOf(Array);
    expect(listing.resources.length).toBeGreaterThan(0);
    for (const r of listing.resources) {
      expect(r).toHaveProperty('uri');
      expect(r).toHaveProperty('name');
      expect((r.uri as string).startsWith('pokeapi://pokemon/')).toBe(true);
    }
  });
});
