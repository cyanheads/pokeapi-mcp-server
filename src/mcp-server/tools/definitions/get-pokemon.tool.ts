/**
 * @fileoverview pokeapi_get_pokemon tool — denormalized Pokémon dossier in one call.
 * @module mcp-server/tools/definitions/get-pokemon.tool
 */

import { tool, z } from '@cyanheads/mcp-ts-core';
import { JsonRpcErrorCode, McpError } from '@cyanheads/mcp-ts-core/errors';
import { withCallDeadline } from '@/services/pokeapi/call-deadline.js';
import { REQUIREMENT_PHRASES } from '@/services/pokeapi/evolution-chain.js';
import { getPokeApiService, UnknownVersionGroupError } from '@/services/pokeapi/pokeapi-service.js';
import {
  DOSSIER_SECTIONS,
  type EvolutionDetail,
  type EvolutionStep,
} from '@/services/pokeapi/types.js';
import { renderWildVersions, WildVersionsSchema } from '../wild-versions.js';

const StatSchema = z.object({
  name: z
    .string()
    .describe('Stat name (hp, attack, defense, special-attack, special-defense, speed).'),
  baseStat: z.number().describe('Base stat value.'),
  effort: z.number().describe('Effort value (EV) yield.'),
});

const AbilitySchema = z.object({
  name: z.string().describe('Ability name in hyphenated lowercase (e.g. "overgrow").'),
  isHidden: z.boolean().describe('True when this is the hidden ability.'),
  slot: z.number().describe('Ability slot (1, 2, or 3).'),
  effectText: z
    .string()
    .nullable()
    .describe('Full English effect description. Null when unavailable.'),
  shortEffectText: z
    .string()
    .nullable()
    .describe('Short English effect description. Null when unavailable.'),
});

const PastTypesSchema = z.object({
  throughGeneration: z
    .string()
    .describe('Last generation this typing applied to (e.g. "generation-v").'),
  types: z.array(z.string()).describe('Type names ordered by slot.'),
});

const PastAbilitiesSchema = z.object({
  throughGeneration: z
    .string()
    .describe('Last generation these slots applied to (e.g. "generation-iv").'),
  abilities: z
    .array(
      z
        .object({
          name: z
            .string()
            .nullable()
            .describe('Ability name in hyphenated lowercase. Null when the slot was empty.'),
          isHidden: z.boolean().describe('True for the hidden-ability slot.'),
          slot: z.number().describe('Ability slot (1, 2, or 3).'),
        })
        .describe('One ability slot as it stood then.'),
    )
    .describe('Slots that differed from later data.'),
});

const PastStatsSchema = z.object({
  throughGeneration: z
    .string()
    .describe('Last generation these values applied to (e.g. "generation-i").'),
  stats: z
    .array(
      z
        .object({
          name: z
            .string()
            .describe(
              'Stat name. Generation I entries list "special", the stat later split into special-attack and special-defense.',
            ),
          baseStat: z.number().describe('Base stat value.'),
          effort: z.number().describe('Effort value (EV) yield.'),
        })
        .describe('One stat as it stood then.'),
    )
    .describe('Stats that differed from later data.'),
});

const MoveSummarySchema = z.object({
  name: z.string().describe('Move name.'),
  learnMethod: z
    .string()
    .describe('PokéAPI learn-method name, such as level-up, machine, or train.'),
  versionGroup: z.string().describe('PokéAPI version group supplying this learn method and level.'),
  levelLearnedAt: z
    .number()
    .describe(
      'Level reported by PokéAPI. Non-level-up methods use zero, and some level-up entries do too. Check learnMethod.',
    ),
});

const EvolutionDetailSchema = z.object({
  versionGroup: z
    .string()
    .nullable()
    .describe('Version group that introduced this method. Null when unspecified.'),
  isDefault: z
    .boolean()
    .nullable()
    .describe(
      'Whether this is the expected main-series evolution for its variety. Null when unspecified.',
    ),
  requiredPokemonForm: z
    .string()
    .nullable()
    .describe('Required starting form. Null when unspecified.'),
  evolvedPokemonForm: z.string().nullable().describe('Resulting form. Null when unspecified.'),
  trigger: z.string().describe('Event that triggers this alternative.'),
  item: z.string().nullable().describe('Item used for evolution. Null when unspecified.'),
  gender: z.number().nullable().describe('Required gender ID. Null when unspecified.'),
  heldItem: z.string().nullable().describe('Required held item. Null when unspecified.'),
  knownMove: z.string().nullable().describe('Required known move. Null when unspecified.'),
  knownMoveType: z
    .string()
    .nullable()
    .describe('Type of a required known move. Null when unspecified.'),
  location: z.string().nullable().describe('Required location. Null when unspecified.'),
  minLevel: z.number().nullable().describe('Minimum level. Null when unspecified.'),
  minHappiness: z.number().nullable().describe('Minimum happiness. Null when unspecified.'),
  minBeauty: z.number().nullable().describe('Minimum beauty. Null when unspecified.'),
  minAffection: z.number().nullable().describe('Minimum affection. Null when unspecified.'),
  nearSpecialRock: z
    .boolean()
    .nullable()
    .describe('Whether proximity to a Moss Rock or Icy Rock is required. Null when unspecified.'),
  needsMultiplayer: z
    .boolean()
    .nullable()
    .describe('Whether multiplayer link play is required. Null when unspecified.'),
  needsOverworldRain: z
    .boolean()
    .nullable()
    .describe('Whether overworld rain is required. Null when unspecified.'),
  partySpecies: z
    .string()
    .nullable()
    .describe('Species required in the party. Null when unspecified.'),
  partyType: z.string().nullable().describe('Type required in the party. Null when unspecified.'),
  relativePhysicalStats: z
    .number()
    .nullable()
    .describe(
      'Required Attack relative to Defense: 1 greater, 0 equal, -1 less. Null when unspecified.',
    ),
  timeOfDay: z
    .string()
    .nullable()
    .describe('Required time of day. Empty string is preserved; null when unspecified.'),
  tradeSpecies: z.string().nullable().describe('Species to trade for. Null when unspecified.'),
  turnUpsideDown: z
    .boolean()
    .nullable()
    .describe('Whether the device must be upside down. Null when unspecified.'),
  region: z.string().nullable().describe('Required region. Null when unspecified.'),
  usedMove: z.string().nullable().describe('Move that must be used. Null when unspecified.'),
  minMoveCount: z.number().nullable().describe('Minimum move uses. Null when unspecified.'),
  minSteps: z.number().nullable().describe('Minimum steps. Null when unspecified.'),
  minDamageTaken: z.number().nullable().describe('Minimum damage taken. Null when unspecified.'),
  allowedNatures: z
    .array(z.string())
    .nullable()
    .describe('Allowed nature names. Empty lists are preserved; null when unspecified.'),
  conditionExpression: z
    .object({
      expression: z.string().describe('Verbatim upstream RPN condition expression; not evaluated.'),
      percentageChance: z
        .number()
        .nullable()
        .describe(
          'Upstream chance percentage, including zero. Null when PokéAPI records no chance.',
        ),
      variables: z.array(z.string()).describe('Names of expression variables in upstream order.'),
    })
    .nullable()
    .describe('Variable-dependent condition supplied by PokéAPI. Null when unspecified.'),
});

const EvolutionStepSchema: z.ZodType<EvolutionStep> = z.lazy(() =>
  z.object({
    species: z.string().describe('Species name.'),
    trigger: z
      .string()
      .describe(
        'Trigger of the summarized alternative (the first marked default, else the first), or base for the root stage.',
      ),
    minLevel: z
      .number()
      .nullable()
      .describe('Minimum level of the summarized alternative. Null when unspecified.'),
    item: z
      .string()
      .nullable()
      .describe('Evolution item of the summarized alternative. Null when unspecified.'),
    condition: z
      .string()
      .nullable()
      .describe(
        'Every requirement of the summarized alternative as comma-separated phrases (e.g. "happiness 160+, know a fairy-type move"). Null when it has none; evolutionDetails contains every method.',
      ),
    evolutionDetails: z
      .array(EvolutionDetailSchema.describe('One complete alternative evolution method.'))
      .describe(
        'All alternative methods in upstream order; empty for a base stage. Requirements apply within each method, never across alternatives.',
      ),
    evolvesTo: z.array(EvolutionStepSchema).describe('Further evolutions from this stage.'),
  }),
);

const SpritesSchema = z.object({
  frontDefault: z.string().nullable().describe('Front default sprite URL.'),
  frontShiny: z.string().nullable().describe('Front shiny sprite URL.'),
  officialArtwork: z.string().nullable().describe('High-quality official artwork URL.'),
});

const VarietySchema = z.object({
  name: z.string().describe('Variety/form name (e.g. "pikachu-alola-cap").'),
  isDefault: z.boolean().describe('True for the canonical form.'),
});

export const getPokemon = tool('pokeapi_get_pokemon', {
  title: 'Get Pokémon',
  description:
    'Get all or selected sections of a Pokémon dossier — base stats, types, abilities (with full English effect text), the typing, abilities, and stats of earlier generations, height/weight, resolved evolution chain, sprite URLs including official artwork, species flavor text, variety list, capture rate, growth rate, gender rate, legendary/mythical flags, egg groups, wild held items with rarity by game version, and (optionally) a summarized learnable-move list. Accepts a Pokémon name (e.g. "bulbasaur", "Mr. Mime") or PokéAPI Pokémon-record ID. A species name with no Pokémon record of its own (e.g. "deoxys") resolves to the default variety of that species ("deoxys-normal"), reported in resolvedFromSpecies. Set include_moves=true to include the move summary (large); defaults to false. In dex, use game_version to select flavor text from a specific game (e.g. "sword", "Fire Red"); falls back to the last English entry in PokéAPI source order when no English entry matches. Use pokeapi_find_pokemon to discover Pokémon by type, generation, or egg group before calling this tool.',
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: true },
  input: z.object({
    identifier: z
      .string()
      .describe(
        'Pokémon name (e.g. "Mr. Mime", "charizard-mega-x") or PokéAPI Pokémon-record ID as a string (e.g. "1", "10034"). A species name (e.g. "deoxys") resolves to its default variety.',
      ),
    sections: z
      .array(z.enum(DOSSIER_SECTIONS).describe('Dossier section name.'))
      .optional()
      .describe(
        'Omit for all sections. Use [] for identity, types, generation, moves and notices only. Duplicates count once. Stats includes height and weight. Breeding includes capture and growth rates. Dex includes flavor text, genus, legendary and mythical flags. History includes past types, abilities and stats. Move selection is independent.',
      ),
    include_moves: z
      .boolean()
      .default(false)
      .describe(
        'Include the full learnable-move summary. Defaults to false because the list is large (100–200+ moves).',
      ),
    version_group: z
      .string()
      .optional()
      .describe(
        'Version-group name or title (e.g. "scarlet-violet" or "Legends: Z-A"). Includes moves and limits them to this group. Blank means omitted.',
      ),
    game_version: z
      .string()
      .optional()
      .describe(
        'Only applies to the dex section. Game version for English flavor text, as a PokéAPI version name or in-game title (e.g. "sword", "omega-ruby", "Fire Red", "Let\'s Go, Pikachu!"). Uses the last English entry in PokéAPI source order when no English entry matches or no version is supplied. The response names the source and reports any requested-version fallback.',
      ),
  }),
  output: z.object({
    id: z
      .number()
      .describe('PokéAPI Pokémon-record ID. Form IDs are not National Pokédex numbers.'),
    name: z.string().describe('Canonical Pokémon name in hyphenated lowercase.'),
    speciesId: z.number().describe('Species ID, also the National Pokédex number.'),
    sections: z
      .array(z.enum(DOSSIER_SECTIONS))
      .describe('Included sections in first-requested order.'),
    heldItems: z
      .array(
        z
          .object({
            item: z.string().describe('Held item name.'),
            versions: WildVersionsSchema,
          })
          .describe('One wild held item.'),
      )
      .nullable()
      .optional()
      .describe('Wild held items across all games. Null when missing, empty when none listed.'),
    pokedexNumbers: z
      .array(
        z
          .object({
            pokedex: z.string().describe('PokéAPI Pokédex name.'),
            entryNumber: z.number().describe('Number assigned to the species in this Pokédex.'),
          })
          .describe('Species entry in one Pokédex.'),
      )
      .optional()
      .describe('Pokédex entries for the species.'),
    hatchCounter: z
      .number()
      .nullable()
      .optional()
      .describe('Species hatch counter in egg cycles. Null when unavailable.'),
    baseHappiness: z
      .number()
      .nullable()
      .optional()
      .describe('Species base friendship. Null when unavailable.'),
    isBaby: z
      .boolean()
      .optional()
      .describe('Whether PokéAPI classifies the species as a baby Pokémon.'),
    resolvedFromSpecies: z
      .string()
      .nullable()
      .describe(
        'Species name the identifier matched when it named no Pokémon record; this dossier is the default variety of that species. Null when the identifier named a Pokémon record directly.',
      ),
    heightDm: z.number().optional().describe('Height in decimetres.'),
    weightHg: z.number().optional().describe('Weight in hectograms.'),
    types: z.array(z.string()).describe('Type names ordered by slot (e.g. ["fire", "flying"]).'),
    stats: z
      .array(StatSchema.describe('Individual base stat entry.'))
      .optional()
      .describe('Base stats.'),
    abilities: z
      .array(AbilitySchema.describe('Ability entry with effect text and hidden-ability flag.'))
      .optional()
      .describe('Abilities with full effect text.'),
    pastTypes: z
      .array(PastTypesSchema.describe('Complete typing through one earlier generation.'))
      .optional()
      .describe(
        'Earlier typings, oldest first. A generation takes the earliest entry whose throughGeneration is at or after it; generations after the last entry use types.',
      ),
    pastAbilities: z
      .array(PastAbilitiesSchema.describe('Changed ability slots through one earlier generation.'))
      .optional()
      .describe(
        'Earlier ability slots, oldest first. Each entry lists only the slots that differed; a slot missing from an entry takes its ability from the next later entry that lists it, else from abilities.',
      ),
    pastStats: z
      .array(PastStatsSchema.describe('Changed stats through one earlier generation.'))
      .optional()
      .describe(
        'Earlier base stats and effort yields, oldest first. Each entry lists only the stats that differed; a stat missing from an entry takes its value from the next later entry that lists it, else from stats. Generation I entries report effort 0.',
      ),
    sprites: SpritesSchema.optional().describe('Sprite URLs.'),
    moves: z
      .array(MoveSummarySchema.describe('Move summary entry — name, learn method, and level.'))
      .describe(
        'Learn methods and levels. Without version_group, each move and method uses its latest available group, with any fallback disclosed in notices.',
      ),
    moveCount: z.number().describe('Total distinct learnable moves across all version groups.'),
    notices: z.array(z.string()).describe('Notices about selection, availability, or fallbacks.'),
    speciesFlavorText: z
      .string()
      .nullable()
      .optional()
      .describe('Selected English flavor text. Null when none is available.'),
    flavorTextVersion: z
      .string()
      .nullable()
      .optional()
      .describe('Game version supplying the English flavor text. Null when none is available.'),
    genus: z
      .string()
      .nullable()
      .optional()
      .describe('English genus (e.g. "Seed Pokémon"). Null when unavailable.'),
    captureRate: z.number().optional().describe('Base capture rate (0–255).'),
    growthRate: z.string().optional().describe('Growth rate name (e.g. "medium-slow").'),
    genderRate: z
      .number()
      .optional()
      .describe(
        'Gender ratio: -1 genderless, 0 always male, 8 always female, 1–7 fraction (eighths) female.',
      ),
    isLegendary: z.boolean().optional().describe('True for legendary Pokémon.'),
    isMythical: z.boolean().optional().describe('True for mythical Pokémon.'),
    evolutionChain: EvolutionStepSchema.nullable()
      .optional()
      .describe('Evolution tree rooted at the base species.'),
    varieties: z
      .array(VarietySchema.describe('Form or variant entry with name and default flag.'))
      .optional()
      .describe('All forms and variants of this species.'),
    generation: z.string().describe('Generation introduced (e.g. "generation-i").'),
    eggGroups: z.array(z.string()).optional().describe('Egg group names.'),
  }),

  errors: [
    {
      reason: 'not_found',
      code: JsonRpcErrorCode.NotFound,
      when: 'The identifier matches no Pokémon record and no species.',
      recovery:
        'Check the spelling against the PokéAPI name list or use a numeric PokéAPI Pokémon-record ID. Common names use hyphens, not spaces.',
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
      ctx.log.info('Getting Pokémon dossier', { identifier: input.identifier });
      const svc = getPokeApiService();
      try {
        return await svc.getPokemonDossier(
          input.identifier,
          input.include_moves,
          input.game_version,
          ctx,
          input.version_group,
          input.sections,
        );
      } catch (err) {
        if (err instanceof UnknownVersionGroupError) {
          throw ctx.fail('invalid_version_group', err.guidance);
        }
        if (err instanceof McpError && err.code === JsonRpcErrorCode.NotFound) {
          throw ctx.fail(
            'not_found',
            `Pokémon "${input.identifier}" not found — check spelling or use a numeric PokéAPI Pokémon-record ID.`,
          );
        }
        throw err;
      }
    }),

  format: (result) => {
    const lines: string[] = [];

    lines.push(`# ${result.name} (PokéAPI ID: ${result.id})`);
    if (result.resolvedFromSpecies) {
      lines.push(
        `**Resolved from species:** ${result.resolvedFromSpecies} (default variety: ${result.name})`,
      );
    }
    lines.push(`**Sections:** ${result.sections.join(', ') || 'None'}`);
    if (result.genus !== undefined) {
      lines.push(`**Genus:** ${result.genus ?? 'Not available'}`);
      lines.push(
        result.speciesFlavorText !== null
          ? `\n**Flavor text (${result.flavorTextVersion}):**\n\n> ${result.speciesFlavorText}`
          : '\n*(Flavor text not available.)*',
      );
    }

    lines.push('\n## Overview');
    lines.push(`**Types:** ${result.types.join(', ') || 'None listed'}`);
    lines.push(`**Generation:** ${result.generation}`);
    lines.push(`**National Pokédex number:** ${result.speciesId}`);
    if (result.pokedexNumbers) {
      const dexEntries = result.pokedexNumbers.map(
        ({ pokedex, entryNumber }) => `${pokedex}: ${entryNumber}`,
      );
      lines.push(`**Pokédex entries:** ${dexEntries.join(', ') || 'None listed'}`);
    }
    if (result.isBaby !== undefined) {
      lines.push(`**Hatch counter:** ${result.hatchCounter ?? 'Not available'}`);
      lines.push(`**Base happiness:** ${result.baseHappiness ?? 'Not available'}`);
      lines.push(`**Baby:** ${result.isBaby ? 'Yes' : 'No'}`);
    }
    if (result.heightDm !== undefined && result.weightHg !== undefined) {
      // heightDm and weightHg are the raw API values; converted to SI for readability
      lines.push(
        `**Height:** ${(result.heightDm / 10).toFixed(1)} m (${result.heightDm} dm) | **Weight:** ${(result.weightHg / 10).toFixed(1)} kg (${result.weightHg} hg)`,
      );
    }
    if (result.genderRate !== undefined) {
      lines.push(`**Capture Rate:** ${result.captureRate} | **Growth Rate:** ${result.growthRate}`);
      // genderRate: -1=genderless, 0=always male, 8=always female, 1–7 = eighths female
      const genderLabel =
        result.genderRate === -1
          ? 'Genderless'
          : result.genderRate === 0
            ? 'Always male'
            : result.genderRate === 8
              ? 'Always female'
              : `${((result.genderRate / 8) * 100).toFixed(0)}% female`;
      lines.push(`**Gender Rate:** ${genderLabel} (raw: ${result.genderRate})`);
    }
    if (result.isLegendary !== undefined) {
      lines.push(`**Legendary:** ${result.isLegendary ? 'Yes' : 'No'}`);
      lines.push(`**Mythical:** ${result.isMythical ? 'Yes' : 'No'}`);
    }
    if (result.eggGroups) {
      lines.push(`**Egg Groups:** ${result.eggGroups.join(', ') || 'None listed'}`);
    }

    if (result.stats) {
      lines.push('\n## Base Stats');
      if (result.stats.length === 0) lines.push('No base stats listed.');
      for (const s of result.stats) {
        lines.push(`**${s.name}:** ${s.baseStat} (EV: ${s.effort})`);
      }
    }

    if (result.abilities) {
      lines.push('\n## Abilities');
      if (result.abilities.length === 0) lines.push('No abilities listed.');
      for (const a of result.abilities) {
        const tag = a.isHidden ? ' *(hidden)*' : ' *(regular)*';
        lines.push(`### ${a.name} (slot ${a.slot})${tag}`);
        lines.push(a.effectText ?? '**Effect:** Not available');
        lines.push(`**Short:** ${a.shortEffectText ?? 'Not available'}`);
      }
    }

    if (result.pastTypes && result.pastAbilities && result.pastStats) {
      lines.push('\n## Past Generations');
      if (result.pastTypes.length + result.pastAbilities.length + result.pastStats.length > 0) {
        lines.push(
          'Each entry holds values through its generation; anything an entry omits comes from the next later entry, then the current data.',
        );
      }
      if (result.pastTypes.length === 0) lines.push('**Past types:** None recorded');
      for (const entry of result.pastTypes) {
        lines.push(
          `**Types through ${entry.throughGeneration}:** ${entry.types.join(', ') || 'None listed'}`,
        );
      }
      if (result.pastAbilities.length === 0) lines.push('**Past abilities:** None recorded');
      for (const entry of result.pastAbilities) {
        const slots = entry.abilities.map(
          (a) => `slot ${a.slot} ${a.isHidden ? 'hidden' : 'regular'}: ${a.name ?? 'empty'}`,
        );
        lines.push(
          `**Abilities through ${entry.throughGeneration}:** ${slots.join('; ') || 'None listed'}`,
        );
      }
      if (result.pastStats.length === 0) lines.push('**Past stats:** None recorded');
      for (const entry of result.pastStats) {
        const values = entry.stats.map((s) => `${s.name} ${s.baseStat} (EV: ${s.effort})`);
        lines.push(
          `**Stats through ${entry.throughGeneration}:** ${values.join(', ') || 'None listed'}`,
        );
      }
    }

    if (result.sprites) {
      lines.push('\n## Sprites');
      lines.push(`**Official Artwork:** ${result.sprites.officialArtwork ?? 'Not available'}`);
      lines.push(`**Front Default:** ${result.sprites.frontDefault ?? 'Not available'}`);
      lines.push(`**Front Shiny:** ${result.sprites.frontShiny ?? 'Not available'}`);
    }

    if (result.evolutionChain !== undefined) {
      lines.push('\n## Evolution Chain');
      if (result.evolutionChain) {
        lines.push(
          'Each stage line summarizes its first default alternative (else its first); every alternative follows separately. Unspecified requirement fields are omitted; false, zero and empty values are shown.',
        );
        lines.push(renderEvolutionStep(result.evolutionChain, 0));
      } else {
        lines.push('*(Evolution chain unavailable.)*');
      }
    }

    if (result.varieties) {
      lines.push('\n## Varieties');
      if (result.varieties.length === 0) lines.push('No varieties listed.');
      for (const v of result.varieties) {
        lines.push(`- ${v.name}${v.isDefault ? ' *(default)*' : ' *(alternative)*'}`);
      }
    }
    if (result.heldItems !== undefined) {
      lines.push('\n## Wild Held Items');
      if (result.heldItems === null) lines.push('Wild item data unavailable.');
      else if (!result.heldItems.length) lines.push('No wild held items listed.');
      else
        for (const row of result.heldItems)
          lines.push(`- ${row.item}: ${renderWildVersions(row.versions)}`);
    }

    lines.push(`\n## Moves`);
    lines.push(`**Total learnable moves:** ${result.moveCount}`);
    if (result.moves.length > 0) {
      for (const m of result.moves) {
        lines.push(
          `- ${m.name} — ${m.learnMethod} (level: ${m.levelLearnedAt}, version group: ${m.versionGroup})`,
        );
      }
    } else if (result.moveCount === 0) {
      lines.push('No learnable moves listed.');
    } else {
      lines.push('No move details returned.');
    }
    lines.push(...result.notices);

    return [{ type: 'text', text: lines.join('\n') }];
  },
});

function renderEvolutionStep(step: EvolutionStep, depth: number): string {
  const indent = '  '.repeat(depth);
  const details = [`trigger: ${step.trigger}`];
  if (step.condition) details.push(step.condition);
  // The condition states the summary's level and item; render them only where it does not.
  const stated = new Set(step.condition?.split(', '));
  if (step.minLevel != null && !stated.has(REQUIREMENT_PHRASES.minLevel(step.minLevel))) {
    details.push(`minimum level: ${step.minLevel}`);
  }
  if (step.item != null && !stated.has(REQUIREMENT_PHRASES.item(step.item))) {
    details.push(`item: ${step.item}`);
  }
  const line = `${indent}→ **${step.species}** *(${details.join(', ')})*`;
  const alternatives = step.evolutionDetails.map((detail, index) =>
    renderEvolutionDetail(detail, index + 1, indent),
  );
  const children = step.evolvesTo.map((child) => renderEvolutionStep(child, depth + 1));
  return [line, ...alternatives, ...children].join('\n');
}

function renderEvolutionDetail(detail: EvolutionDetail, index: number, indent: string): string {
  const requirements: Array<[string, string | number | boolean | string[] | null]> = [
    ['Trigger', detail.trigger],
    ['Item', detail.item],
    ['Gender ID', detail.gender],
    ['Held item', detail.heldItem],
    ['Known move', detail.knownMove],
    ['Known move type', detail.knownMoveType],
    ['Location', detail.location],
    ['Minimum level', detail.minLevel],
    ['Minimum happiness', detail.minHappiness],
    ['Minimum beauty', detail.minBeauty],
    ['Minimum affection', detail.minAffection],
    ['Near special rock', detail.nearSpecialRock],
    ['Needs multiplayer', detail.needsMultiplayer],
    ['Needs overworld rain', detail.needsOverworldRain],
    ['Party species', detail.partySpecies],
    ['Party type', detail.partyType],
    ['Relative physical stats', detail.relativePhysicalStats],
    ['Time of day', detail.timeOfDay],
    ['Trade species', detail.tradeSpecies],
    ['Turn upside down', detail.turnUpsideDown],
    ['Region', detail.region],
    ['Used move', detail.usedMove],
    ['Minimum move count', detail.minMoveCount],
    ['Minimum steps', detail.minSteps],
    ['Minimum damage taken', detail.minDamageTaken],
    ['Allowed natures', detail.allowedNatures],
  ];
  const rendered = requirements
    .filter(([, value]) => value !== null)
    .map(([label, value]) => {
      const text = Array.isArray(value)
        ? value.length > 0
          ? value.join(', ')
          : '[]'
        : value === ''
          ? '""'
          : String(value);
      return `${label}: ${text}`;
    });
  const lines = [
    `${indent}  Alternative ${index} — Introduced: ${detail.versionGroup ?? 'Not specified'}; Default: ${detail.isDefault ?? 'Not specified'}`,
    `${indent}    Forms — Required: ${detail.requiredPokemonForm ?? 'Not specified'}; Evolved: ${detail.evolvedPokemonForm ?? 'Not specified'}`,
    `${indent}    Requirements — ${rendered.join('; ')}`,
  ];
  if (detail.conditionExpression) {
    const condition = detail.conditionExpression;
    lines.push(
      `${indent}    Condition expression (not evaluated): ${condition.expression}; Chance: ${condition.percentageChance === null ? 'unspecified' : `${condition.percentageChance}%`}; Variables: ${condition.variables.length > 0 ? condition.variables.join(', ') : '[]'}`,
    );
  }
  return lines.join('\n');
}
