/**
 * @fileoverview pokeapi_get_move tool — move details by name or ID.
 * @module mcp-server/tools/definitions/get-move.tool
 */

import { tool, z } from '@cyanheads/mcp-ts-core';
import { JsonRpcErrorCode, McpError } from '@cyanheads/mcp-ts-core/errors';
import { withCallDeadline } from '@/services/pokeapi/call-deadline.js';
import { getPokeApiService, UnknownVersionGroupError } from '@/services/pokeapi/pokeapi-service.js';

export const getMove = tool('pokeapi_get_move', {
  title: 'Get Move',
  description:
    'Get a move by name or ID from pokeapi_find_moves or pokeapi_get_pokemon with include_moves=true. Returns current stats, generation of introduction, battle metadata, sparse past values, stat changes, English effects (latest in-game description if prose is missing) and TM, TR or HM by version group. Use include_learners=true to list Pokémon that can learn it. Only machine rows are filtered by version_group.',
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: true },
  input: z.object({
    identifier: z
      .string()
      .describe(
        'Move name (e.g. "flamethrower", "King’s Shield", "close-combat") or numeric ID as a string.',
      ),
    include_learners: z
      .boolean()
      .default(false)
      .describe(
        'Include the list of Pokémon that can learn this move. Defaults to false as the list can be large.',
      ),
    version_group: z
      .string()
      .optional()
      .describe(
        'Version-group name or title (e.g. "scarlet-violet" or "Legends: Z-A"). Limits machine rows to this group. Blank means omitted.',
      ),
  }),
  output: z.object({
    id: z.number().describe('Move ID.'),
    name: z.string().describe('Move name in hyphenated lowercase.'),
    generation: z
      .string()
      .nullable()
      .describe('Generation that introduced the move. Null if unavailable.'),
    meta: z
      .object({
        category: z
          .string()
          .describe('Move effect category. A clue to stat recipients alongside target.'),
        ailment: z.string().describe('Ailment name, including the literal "none".'),
        ailmentChance: z
          .number()
          .nullable()
          .describe('Raw ailment chance (%). Zero can accompany a primary effect.'),
        flinchChance: z.number().nullable().describe('Raw flinch chance (%).'),
        statChance: z.number().nullable().describe('Raw stat change chance (%).'),
        critRate: z.number().nullable().describe('Critical hit stage increase.'),
        drain: z
          .number()
          .nullable()
          .describe('HP regained as a percentage of damage dealt. Negative for recoil.'),
        healing: z.number().nullable().describe('HP restored as a percentage of maximum HP.'),
        minHits: z.number().nullable().describe('Minimum number of hits.'),
        maxHits: z.number().nullable().describe('Maximum number of hits.'),
        minTurns: z.number().nullable().describe('Minimum duration in turns.'),
        maxTurns: z.number().nullable().describe('Maximum duration in turns.'),
      })
      .nullable()
      .describe(
        'Battle metadata. Raw chance fields do not measure move success. Null indicates unavailable data.',
      ),
    pastValues: z
      .array(
        z
          .object({
            versionGroup: z.string().describe('Version group where the change took effect.'),
            power: z.number().nullable().describe('Previous raw base power.'),
            accuracy: z.number().nullable().describe('Previous raw accuracy (%).'),
            pp: z.number().nullable().describe('Previous base PP.'),
            effectChance: z.number().nullable().describe('Previous effect chance (%).'),
            type: z
              .string()
              .nullable()
              .describe('Previous type name, including the literal "unknown".'),
          })
          .describe(
            'Values recorded before this version group. Null means no prior value supplied for that field.',
          ),
      )
      .nullable()
      .describe(
        'Sparse changes in PokéAPI order, independent of version_group. Empty if none listed, null when history is unavailable.',
      ),
    type: z.string().describe('Elemental type (e.g. "fire").'),
    damageClass: z
      .string()
      .nullable()
      .describe('Damage class: physical, special, or status. Null when unavailable.'),
    power: z
      .number()
      .nullable()
      .describe(
        'Base power. Null when the move has no fixed base power (status moves and variable-power moves), including where PokéAPI lists a placeholder power of 0.',
      ),
    accuracy: z
      .number()
      .nullable()
      .describe(
        'Accuracy percentage (1–100). Null for moves that never miss or skip the accuracy check, including where PokéAPI lists a placeholder accuracy of 0.',
      ),
    pp: z.number().nullable().describe('Base PP. Null when unavailable.'),
    priority: z
      .number()
      .describe('Priority bracket (positive = higher priority, negative = lower).'),
    effectChance: z
      .number()
      .nullable()
      .describe('Secondary effect chance percentage. Null when not applicable.'),
    effectText: z
      .string()
      .nullable()
      .describe(
        "PokéAPI's full English effect description. When it has none, the latest English in-game flavor text, folded to one line and named by effectTextVersionGroup. Null when neither exists.",
      ),
    shortEffectText: z
      .string()
      .nullable()
      .describe(
        "PokéAPI's short English effect summary. Null when unavailable, including whenever effectText is flavor text.",
      ),
    effectTextVersionGroup: z
      .string()
      .nullable()
      .describe(
        "Version group whose in-game flavor text effectText carries. Null when effectText is PokéAPI's effect description or absent.",
      ),
    target: z.string().describe('Target selection (e.g. "selected-pokemon", "all-opponents").'),
    statChanges: z
      .array(
        z
          .object({
            stat: z.string().describe('Stat name.'),
            change: z.number().describe('Stat stage change (positive = buff, negative = debuff).'),
          })
          .describe('Stat stage change entry — affected stat and magnitude.'),
      )
      .describe(
        'Stat stage changes. Category and target alone cannot establish whether changes affect the user or the target. See effectText for recipients and conditions.',
      ),
    learnedByPokemon: z
      .array(z.string())
      .describe('Pokémon names that can learn this move (populated when include_learners=true).'),
    learnersIncluded: z
      .boolean()
      .describe('True when the learner list was requested, including when no learners are known.'),
    machines: z
      .array(
        z
          .object({
            versionGroup: z.string().describe('Version group this machine row applies to.'),
            item: z
              .string()
              .nullable()
              .describe(
                'TM, TR, or HM item (e.g. "tm149") that teaches the move in the version group. Null when its machine record could not be read; notices name the group.',
              ),
          })
          .describe('The machine that teaches this move in one version group.'),
      )
      .describe(
        'One row per version group in upstream order. Empty when no machine teaches the move, or when version_group names a group without a row.',
      ),
    notices: z
      .array(z.string())
      .describe('Notices about version-group selection and machine records that were not read.'),
  }),

  errors: [
    {
      reason: 'not_found',
      code: JsonRpcErrorCode.NotFound,
      when: 'The identifier resolves to no move in PokéAPI.',
      recovery: 'Use a name or numeric ID from pokeapi_find_moves.',
    },
    {
      reason: 'invalid_version_group',
      code: JsonRpcErrorCode.InvalidParams,
      when: 'The supplied version_group is not a known PokéAPI version-group name.',
      recovery: 'Use a listed group name or a unique group title, or omit version_group.',
    },
  ],

  handler: (input, context) =>
    withCallDeadline(context, async (ctx) => {
      ctx.log.info('Getting move details', { identifier: input.identifier });
      const svc = getPokeApiService();
      try {
        const move = await svc.getMoveDetails(input.identifier, ctx, input.version_group);
        return {
          ...move,
          learnedByPokemon: input.include_learners ? move.learnedByPokemon : [],
          learnersIncluded: input.include_learners,
        };
      } catch (err) {
        if (err instanceof UnknownVersionGroupError) {
          throw ctx.fail('invalid_version_group', err.guidance);
        }
        if (err instanceof McpError && err.code === JsonRpcErrorCode.NotFound) {
          throw ctx.fail(
            'not_found',
            `Move "${input.identifier}" not found — check spelling or use a numeric ID.`,
          );
        }
        throw err;
      }
    }),

  format: (result) => {
    const lines: string[] = [];

    lines.push(`# ${result.name} (Move #${result.id})`);
    lines.push(`**Introduced:** ${result.generation ?? 'Unavailable'}`);
    lines.push(
      `**Type:** ${result.type} | **Class:** ${result.damageClass ?? 'N/A'} | **Target:** ${result.target}`,
    );

    const powerStr = result.power != null ? String(result.power) : '—';
    const accStr = result.accuracy != null ? `${result.accuracy}%` : '—';
    const ppStr = result.pp != null ? String(result.pp) : '—';
    lines.push(
      `**Power:** ${powerStr} | **Accuracy:** ${accStr} | **PP:** ${ppStr} | **Priority:** ${result.priority}`,
    );

    lines.push(
      `**Effect Chance:** ${result.effectChance == null ? 'Not applicable' : `${result.effectChance}%`}`,
    );

    lines.push(
      result.effectTextVersionGroup
        ? `\n## Effect (${result.effectTextVersionGroup} flavor text)`
        : '\n## Effect',
    );
    if (result.effectText) {
      lines.push(result.effectText);
    } else if (result.shortEffectText) {
      lines.push(result.shortEffectText);
    } else {
      lines.push('*(Effect description not available.)*');
    }
    // Always surface shortEffectText when distinct
    if (result.shortEffectText && result.shortEffectText !== result.effectText) {
      lines.push(`\n**Summary:** ${result.shortEffectText}`);
    }

    lines.push('\n## Battle metadata');
    const meta = result.meta;
    if (meta) {
      const percent = (value: number | null) => (value === null ? '—' : `${value}%`);
      lines.push(
        `Category: ${meta.category} | Ailment: ${meta.ailment}`,
        `Raw chances (%): ailment ${meta.ailmentChance ?? '—'}, flinch ${meta.flinchChance ?? '—'}, stat ${meta.statChance ?? '—'}. These do not measure move success. Zero can accompany a primary effect.`,
        `Critical stage: ${meta.critRate ?? '—'} | Drain: ${percent(meta.drain)} of damage (negative for recoil) | Healing: ${percent(meta.healing)} of maximum HP`,
        `Hits (min/max): ${meta.minHits ?? '—'}/${meta.maxHits ?? '—'} | Turns (min/max): ${meta.minTurns ?? '—'}/${meta.maxTurns ?? '—'}`,
      );
    } else lines.push('Battle metadata unavailable.');

    lines.push('\n## Past values');
    if (result.pastValues?.length) {
      lines.push(
        'Values before each version group. A dash means no prior value supplied.',
        '| Version group | Power | Accuracy (%) | PP | Effect chance (%) | Type |',
        '| --- | --- | --- | --- | --- | --- |',
      );
      for (const row of result.pastValues)
        lines.push(
          `| ${row.versionGroup} | ${row.power ?? '—'} | ${row.accuracy ?? '—'} | ${row.pp ?? '—'} | ${row.effectChance ?? '—'} | ${row.type ?? '—'} |`,
        );
    } else lines.push(result.pastValues ? 'No past values listed.' : 'History unavailable.');

    lines.push('\n## Stat Changes');
    if (result.statChanges.length > 0) {
      lines.push('Category and target are clues. Check effectText for recipients and conditions.');
      for (const sc of result.statChanges) {
        const sign = sc.change > 0 ? '+' : '';
        lines.push(`**${sc.stat}:** ${sign}${sc.change}`);
      }
    } else {
      lines.push('No stat changes.');
    }

    lines.push('\n## Machines');
    if (result.machines.length > 0) {
      lines.push('| Version group | Item |', '| --- | --- |');
      for (const row of result.machines) {
        lines.push(`| ${row.versionGroup} | ${row.item ?? 'Unavailable'} |`);
      }
    } else {
      lines.push('No TM, TR, or HM listed.');
    }
    if (result.notices.length > 0) {
      lines.push('\n## Notices', ...result.notices.map((notice) => `- ${notice}`));
    }

    lines.push('\n## Learned By');
    lines.push(`**Learners included:** ${result.learnersIncluded ? 'Yes' : 'No'}`);
    if (result.learnedByPokemon.length > 0) {
      lines.push(result.learnedByPokemon.join(', '));
    } else if (result.learnersIncluded) {
      lines.push('No known learners.');
    } else {
      lines.push('\n*(Pass include_learners=true to include the learner list.)*');
    }

    return [{ type: 'text', text: lines.join('\n') }];
  },
});
