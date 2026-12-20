/**
 * @fileoverview Wild holding version details shared by Pokémon and item tools.
 * @module mcp-server/tools/wild-versions
 */
import { z } from '@cyanheads/mcp-ts-core';
import type { WildVersions } from '@/services/pokeapi/types.js';

/** An absent version list stays distinct from an empty one. */
export const WildVersionsSchema = z
  .array(
    z
      .object({
        version: z.string().describe('Game version name.'),
        rarity: z
          .number()
          .nullable()
          .describe('Reported wild holding percentage, including zero. Null when unavailable.'),
      })
      .describe('Rarity in one game.'),
  )
  .nullable()
  .describe('All reported game versions. Null when version data is unavailable.');

/** Render all version percentages in source order. */
export function renderWildVersions(versions: WildVersions): string {
  if (!versions) return 'Version data unavailable.';
  return (
    versions
      .map(({ version, rarity }) => `${version} ${rarity === null ? 'unknown' : `${rarity}%`}`)
      .join(', ') || 'No versions listed.'
  );
}
