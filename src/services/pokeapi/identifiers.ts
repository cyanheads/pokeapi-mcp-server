/**
 * @fileoverview PokéAPI display names, record IDs, title keys and substring queries.
 * @module services/pokeapi/identifiers
 */

function foldName(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/['’‘`.:]/g, '')
    .replace(/[\p{Pd}_,]/gu, '-')
    .replaceAll('♀', '-f')
    .replaceAll('♂', '-m')
    .trim()
    .replace(/\s+/g, '-');
}

/** Only an original digit string may become an ID. A rejected ID stays empty on a second fold. */
export function normalizeIdentifier(identifier: string | number): string {
  const raw = String(identifier).trim();
  if (/^#?\d+$/.test(raw)) {
    const digits = raw.startsWith('#') ? raw.slice(1) : raw;
    return digits.length > MAX_IDENTIFIER_LENGTH ? '' : digits.replace(/^0+/, '');
  }
  const folded = foldName(raw);
  return /[a-z]/.test(folded) ? folded : '';
}

/** Longest normalized path segment and cache key suffix. */
export const MAX_IDENTIFIER_LENGTH = 100;

/** Game versions and groups tolerate differences in title punctuation and spacing. */
export function versionKey(version: string): string {
  return foldName(version).replace(/[^a-z0-9]/g, '');
}

/** Query tokens are substrings, so digits and their padding stay literal. */
export function queryTokens(query: string | undefined): string[] {
  return query?.split(/\s+/).map(foldName).filter(Boolean) ?? [];
}

/** Offer the complete filter vocabulary when PokéAPI could supply it. */
export function filterNameGuidance(names: readonly string[] | undefined): string {
  return names?.length
    ? `Valid names: ${names.join(', ')}.`
    : 'The list of valid names could not be retrieved.';
}
