/**
 * @fileoverview Select dossier fields available directly from Pokémon and species records.
 * @module services/pokeapi/dossier-sections
 */
import { foldFlavorText } from './effect-text.js';
import { versionKey } from './identifiers.js';
import { typeNamesBySlot } from './type-matchups.js';
import type { DossierSection, PokemonStat, RawPokemon, RawPokemonSpecies } from './types.js';
import { wildVersions } from './wild-versions.js';

const toStat = (s: RawPokemon['stats'][number]): PokemonStat => ({
  name: s.stat.name,
  baseStat: s.base_stat,
  effort: s.effort,
});

/** Adds flavor fallback notices only when the caller selected dex. */
export function dossierSections(
  pokemon: RawPokemon,
  species: RawPokemonSpecies,
  sections: ReadonlySet<DossierSection>,
  notices: string[],
  gameVersion: string | undefined,
) {
  return {
    ...(sections.has('stats') && {
      heightDm: pokemon.height,
      weightHg: pokemon.weight,
      stats: pokemon.stats.map(toStat),
    }),
    ...(sections.has('breeding') && {
      hatchCounter: species.hatch_counter ?? null,
      baseHappiness: species.base_happiness ?? null,
      isBaby: species.is_baby,
      captureRate: species.capture_rate,
      growthRate: species.growth_rate.name,
      genderRate: species.gender_rate,
      eggGroups: species.egg_groups.map((e) => e.name),
    }),
    ...(sections.has('dex') && dexFields(species, notices, gameVersion)),
    ...(sections.has('history') && {
      pastTypes: pokemon.past_types.map((entry) => ({
        throughGeneration: entry.generation.name,
        types: typeNamesBySlot(entry.types),
      })),
      pastAbilities: pokemon.past_abilities.map((entry) => ({
        throughGeneration: entry.generation.name,
        abilities: entry.abilities.map((a) => ({
          name: a.ability?.name ?? null,
          isHidden: a.is_hidden,
          slot: a.slot,
        })),
      })),
      pastStats: pokemon.past_stats.map((entry) => ({
        throughGeneration: entry.generation.name,
        stats: entry.stats.map(toStat),
      })),
    }),
    ...(sections.has('sprites') && {
      sprites: {
        frontDefault: pokemon.sprites.front_default,
        frontShiny: pokemon.sprites.front_shiny,
        officialArtwork: pokemon.sprites.other?.['official-artwork']?.front_default ?? null,
      },
    }),
    ...(sections.has('varieties') && {
      varieties: species.varieties.map((v) => ({ name: v.pokemon.name, isDefault: v.is_default })),
    }),
    ...(sections.has('heldItems') && {
      heldItems:
        pokemon.held_items?.map((h) => ({
          item: h.item.name,
          versions: wildVersions(h.version_details),
        })) ?? null,
    }),
  };
}

function dexFields(species: RawPokemonSpecies, notices: string[], gameVersion: string | undefined) {
  const genusEntry = species.genera.find((g) => g.language.name === 'en');
  const englishEntries = species.flavor_text_entries.filter(
    (entry) => entry.language.name === 'en',
  );
  // Game versions match by key, so "Let's Go, Pikachu!" selects lets-go-pikachu; blank asks for none.
  const requestedVersion = gameVersion?.trim() || undefined;
  const requestedKey = requestedVersion && versionKey(requestedVersion);
  const match = requestedKey
    ? englishEntries.find((entry) => versionKey(entry.version.name) === requestedKey)
    : undefined;
  const flavorEntry = match ?? englishEntries.at(-1);
  if (!flavorEntry) {
    notices.push(
      requestedVersion
        ? `No English flavor text is available for ${requestedVersion} or any other version.`
        : 'No English flavor text is available.',
    );
  } else if (requestedVersion && !match) {
    notices.push(
      `No English flavor text matches ${requestedVersion}. Showing the entry from ${flavorEntry.version.name}.`,
    );
  }
  return {
    pokedexNumbers: species.pokedex_numbers.map(({ pokedex, entry_number }) => ({
      pokedex: pokedex.name,
      entryNumber: entry_number,
    })),
    speciesFlavorText: flavorEntry ? foldFlavorText(flavorEntry.flavor_text) : null,
    flavorTextVersion: flavorEntry?.version.name ?? null,
    genus: genusEntry?.genus ?? null,
    isLegendary: species.is_legendary,
    isMythical: species.is_mythical,
  };
}
