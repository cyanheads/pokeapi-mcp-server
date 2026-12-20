---
name: pokeapi-guide
description: Use pokeapi_* tools for form-aware Pokémon discovery, move history, wild held items, evolution requirements and type matchups. Check search coverage and game-version limits before drawing conclusions.
license: Apache-2.0
metadata:
  author: "cyanheads"
  version: "1.3"
---

## Scope

Use PokéAPI for static mainline Pokémon game data. Access is keyless and read-only. Competitive tiers, usage statistics, and metagame analysis are outside this server's coverage; it does not calculate battle damage or establish game-specific team legality.

## Identifiers

Carry the names returned by `pokeapi_find_pokemon` into `pokeapi_get_pokemon`. Type-only searches return Pokémon-record IDs, including alternate forms; searches containing a generation, regional pokédex, or egg-group filter return species IDs. A dossier's `speciesId` is its National Pokédex number; regional numbers come from `pokedexNumbers` or a dex-filtered search's `entryNumber`. Use returned names for follow-up lookups, never regional entry numbers as record IDs.

Use the dossier's `varieties` names to request a particular form. Use its move and ability names with `pokeapi_get_move` and `pokeapi_get_ability`. Evolution alternatives can supply item and move names for `pokeapi_get_item` and `pokeapi_get_move`.

For a padded Pokédex number, `#0025` works as an identifier. Encode the hash as `%23` in a resource URI. When a name includes punctuation, try its display spelling (`Mr. Mime`, `Nidoran♀`) in a category search. Use a returned slug for the next call, including any double hyphens.

## Gates

- Before reporting no matches, inspect the search notice and total. A missing category filter is not a completed search; an empty page beyond the total is not an empty result set. Follow pagination until the requested set is covered before claiming an exhaustive list.
- Before ruling out an alternate form by type, distinguish type-only searches from mixed searches. Mixed searches intersect species/default-record IDs; a type found only on an alternate form does not qualify its species. Use a type-only search and inspect the relevant form dossiers when alternate forms matter.
- Before claiming a Pokémon can learn a move in a particular game, pass a nonblank group name or title such as `Legends: Z-A` in `version_group` and inspect the returned methods, levels, and source groups. The unscoped summary combines groups, and a move's learner list has no game-version qualification. Neither proves competitive-format legality or transfer eligibility. Include `dex` for a Pokédex quotation. `game_version` selects flavor text only, by version name or in-game title ("Fire Red"). Check the returned source and any fallback notice.
- Before naming a TM, TR, or HM for a game, request that game's version group on `pokeapi_get_move` or `pokeapi_get_item` and read the `machines` rows. A machine item's effect text is one description for every game and can name a different move than the row does; a null row and its notice mean the record was not read, not that no machine exists. An item or move's `effectText` can be one game's in-game text, attributed by `effectTextVersionGroup`.
- Before reporting a Pokémon's typing, abilities, or stats for an older game, read the dossier's `pastTypes`, `pastAbilities`, and `pastStats`: each entry holds values through its `throughGeneration`, and anything it omits comes from the next later entry, then the current data. The current fields are not the older game's values.
- Before explaining an evolution, inspect the relevant branch's complete `evolutionDetails`. Requirements combine within one alternative, not across alternatives. Preserve version and form qualifiers; the stage summary covers one alternative (the first marked default, else the first), and `evolutionDetails` is the complete record. An unevaluated condition expression is not a verified satisfied condition.
- Before recommending a battle counter, separate type effectiveness from the battle outcome. The matchup calculation uses type relations; consult the actual form's ability effects and relevant move/item details rather than treating its multiplier table as a damage calculation or win guarantee. A move's `statChanges` do not say whether they land on the user or the target; read its `effectText`.
- For a historical move comparison, read `pastValues` as changes at a boundary. Thunderbolt’s 95 power on the `x-y` row is the value **before** X and Y. Preserve zero and leave null fields unresolved. A machine filter leaves the entire history in place.
- Check `effectText` before interpreting `meta`. Thunder Wave reports an ailment chance of zero and still causes paralysis on a successful hit. A move’s category and target alone cannot establish who receives a stat change.

## Core chain

Discover candidates with `pokeapi_find_pokemon`, then inspect returned names with `pokeapi_get_pokemon`. When the task names a regional, Mega, or other alternate form, select its exact name from `varieties` and fetch that dossier before comparing stats, abilities, or matchups.

For a first comparison, request `sections: ["stats", "breeding"]` to skip ability and evolution reads. A field outside the selected sections is unrequested. Fetch `history` for older stats or `varieties` for form names. Move inclusion remains independent of the section list.

## Workflows

Use `pokeapi_find_moves` to shortlist moves by current type, damage class or generation of introduction. Follow a returned ID with `pokeapi_get_move`. Check the specific Pokémon’s learnset separately before recommending the move for a game.

To find a wild Lucky Egg in Platinum, look up `lucky-egg` with `pokeapi_get_item` and select holders whose `versions` contain `platinum`. Read each matching row’s `rarity` as a percentage. For the reverse question, select `heldItems` on the Pokémon dossier. `version_group` and `game_version` leave wild holdings unfiltered. A missing list is unknown, while `[]` records no entries.

For a type-coverage comparison, query each resolved form with `pokeapi_get_type_matchups`, which also takes a two-type `type` such as "water/ground". Retain the numeric composed multipliers so a 4× weakness remains distinct from a 2× weakness. For offensive coverage, read each type's attacks in `offensiveByType`, then inspect the actual moves with `pokeapi_get_move`; a type's attacking relations do not say which moves the Pokémon has. For an older game, pass its `generation`: relations and typings are then as they stood then, and `not_in_generation` means a type or form did not exist yet.

For "which TM teaches X in game Y", call `pokeapi_get_move` with `version_group`; for "what is TM25 in game Y", call `pokeapi_get_item` with `version_group`.

For evolution research, walk the dossier's tree to the requested starting stage, then follow the desired descendant branch. Read every applicable evolution alternative at each step. Resolve named items or moves with their detail tools when the user needs their effects, keeping unknown version/form conditions explicit.
