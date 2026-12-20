/**
 * @fileoverview Normalize wild item rarity on both Pokémon and item records.
 * @module services/pokeapi/wild-versions
 */
import type { RawWildVersions, WildVersions } from './types.js';

/** Preserve source order and recorded zeroes. Missing data stays unknown. */
export function wildVersions(details: RawWildVersions | undefined): WildVersions {
  return (
    details?.map(({ version, rarity }) => ({ version: version.name, rarity: rarity ?? null })) ??
    null
  );
}
