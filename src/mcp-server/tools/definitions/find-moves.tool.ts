/**
 * @fileoverview Move discovery from PokéAPI category lists.
 * @module mcp-server/tools/definitions/find-moves.tool
 */

import { tool, z } from '@cyanheads/mcp-ts-core';
import { JsonRpcErrorCode, McpError } from '@cyanheads/mcp-ts-core/errors';
import { withCallDeadline } from '@/services/pokeapi/call-deadline.js';
import { filterNameGuidance, queryTokens } from '@/services/pokeapi/identifiers.js';
import { getPokeApiService } from '@/services/pokeapi/pokeapi-service.js';

const categories = [
  ['type', 'type'],
  ['damage_class', 'move-damage-class'],
  ['generation', 'generation'],
] as const;
const limit = z.number().int().positive().describe('Page size. Defaults to 50.');
const offset = z
  .number()
  .int()
  .nonnegative()
  .describe('Number of matching moves to skip. Defaults to 0.');

/** Search current move classifications and introduction generations without reading move details. */
export const findMoves = tool('pokeapi_find_moves', {
  title: 'Find Moves',
  description:
    'Find moves by current type, current damage class or generation of introduction. Supply at least one category. All supplied filters must match. With no category the page is empty and includes guidance. Use a returned name or ID with pokeapi_get_move for stats, history, machines and learners.',
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  input: z.object({
    type: z
      .string()
      .optional()
      .describe('Current type name (e.g. "electric") or type ID as a string.'),
    damage_class: z
      .string()
      .optional()
      .describe('Current damage class ("physical", "special", "status") or class ID as a string.'),
    generation: z
      .string()
      .optional()
      .describe('Generation of introduction (e.g. "Generation III", "generation-iii" or "3").'),
    query: z
      .string()
      .max(100)
      .optional()
      .describe(
        'Narrow the category results by name. Each whitespace-separated token must occur in the name, ignoring case and accents. At most 100 characters.',
      ),
    limit: limit.default(50).describe('Maximum number of results. Defaults to 50.'),
    offset: offset.default(0).describe('Start at this zero-based position. Defaults to 0.'),
  }),
  output: z.object({
    moves: z
      .array(
        z
          .object({
            id: z.number().describe('PokéAPI move ID.'),
            name: z.string().describe('Canonical PokéAPI move name.'),
          })
          .describe('Move identifier pair.'),
      )
      .describe('Matching moves in ascending ID order on this page.'),
    totalCount: z.number().describe('Matching moves before pagination.'),
    shown: z.number().describe('Number of moves on this page.'),
  }),
  enrichment: {
    appliedFilters: z
      .object({
        type: z.string().optional().describe('Normalized type name or ID.'),
        damage_class: z.string().optional().describe('Normalized damage class or ID.'),
        generation: z.string().optional().describe('Normalized generation name or ID.'),
        query: z.string().optional().describe('Normalized tokens joined by spaces when applied.'),
        limit,
        offset,
      })
      .describe('Applied filters and pagination controls.'),
    notice: z
      .string()
      .optional()
      .describe('Guidance for missing categories, no matches or an offset beyond the results.'),
  },
  enrichmentTrailer: {
    appliedFilters: { render: (filters) => `**appliedFilters:** ${JSON.stringify(filters)}` },
  },
  errors: [
    {
      reason: 'invalid_filter',
      code: JsonRpcErrorCode.ValidationError,
      when: 'A category is unknown or a nonblank query yields no searchable tokens.',
      recovery: 'Use a listed category name or ID and include searchable characters in each query.',
    },
  ],
  handler: (input, context) =>
    withCallDeadline(context, async (ctx) => {
      const svc = getPokeApiService();
      const filters = categories.flatMap(([key, resource]) => {
        const supplied = input[key];
        return supplied?.trim()
          ? [{ key, resource, supplied, value: svc.normalizeIdentifier(supplied) }]
          : [];
      });
      const tokens = filters.length ? queryTokens(input.query) : [];
      ctx.enrich({
        appliedFilters: {
          ...Object.fromEntries(filters.map(({ key, value }) => [key, value])),
          ...(tokens.length ? { query: tokens.join(' ') } : {}),
          limit: input.limit,
          offset: input.offset,
        },
      });
      if (filters.length && input.query?.trim() && !tokens.length)
        throw ctx.fail('invalid_filter', 'The query has no searchable characters.');
      const [first, ...others] = await Promise.all(
        filters.map(async ({ key, resource, supplied, value }) => {
          try {
            return await svc.getMovesByCategory(resource, value, ctx);
          } catch (err) {
            if (!(err instanceof McpError && err.code === JsonRpcErrorCode.NotFound)) throw err;
            const names = await svc.getFilterNames(resource, ctx);
            const suppliedValue = JSON.stringify(supplied);
            throw ctx.fail(
              'invalid_filter',
              `Unrecognized ${key} filter ${suppliedValue}. ${filterNameGuidance(names)}`,
            );
          }
        }),
      );
      if (!first) {
        ctx.enrich.notice(
          'Provide at least one of type, damage_class or generation. A query can only narrow category results.',
        );
        return { moves: [], totalCount: 0, shown: 0 };
      }
      const ids = others.map((rows) => new Set(rows.map((row) => row.id)));
      const results = first
        .filter(
          ({ id, name }) =>
            ids.every((set) => set.has(id)) && tokens.every((token) => name.includes(token)),
        )
        .sort((a, b) => a.id - b.id);
      const totalCount = results.length;
      const moves = results.slice(input.offset, input.offset + input.limit);
      if (!totalCount)
        ctx.enrich.notice(
          'No moves matched the provided filters. Try relaxing one or more filters.',
        );
      else if (!moves.length)
        ctx.enrich.notice(
          `Offset ${input.offset} is beyond the ${totalCount} matching moves. Retry with offset: 0.`,
        );
      return { moves, totalCount, shown: moves.length };
    }),
  format: ({ moves, totalCount, shown }) => [
    {
      type: 'text',
      text: [
        `**Total matches:** ${totalCount} | **Showing:** ${shown}`,
        ...moves.map(({ id, name }) => `- ${id} — ${name}`),
      ].join('\n'),
    },
  ],
});
