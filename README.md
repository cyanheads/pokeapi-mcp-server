<div align="center">
  <h1>@cyanheads/pokeapi-mcp-server</h1>
  <p><b>Look up Pokémon, moves, abilities, items, natures, and type matchups from PokéAPI v2 via MCP. STDIO or Streamable HTTP.</b>
  <div>8 Tools • 2 Resources • 1 Prompt</div>
  </p>
</div>

<div align="center">

[![Version](https://img.shields.io/badge/Version-0.3.2-blue.svg?style=flat-square)](./CHANGELOG.md) [![License](https://img.shields.io/badge/License-Apache%202.0-orange.svg?style=flat-square)](./LICENSE) [![Docker](https://img.shields.io/badge/Docker-ghcr.io-2496ED?style=flat-square&logo=docker&logoColor=white)](https://github.com/users/cyanheads/packages/container/package/pokeapi-mcp-server) [![MCP SDK](https://img.shields.io/badge/MCP%20SDK-^2.5.0-green.svg?style=flat-square)](https://modelcontextprotocol.io/) [![npm](https://img.shields.io/npm/v/@cyanheads/pokeapi-mcp-server?style=flat-square&logo=npm&logoColor=white)](https://www.npmjs.com/package/@cyanheads/pokeapi-mcp-server) [![TypeScript](https://img.shields.io/badge/TypeScript-^7.1.2-3178C6.svg?style=flat-square)](https://www.typescriptlang.org/) [![Bun](https://img.shields.io/badge/Bun-v1.4.4-blueviolet.svg?style=flat-square)](https://bun.sh/)

</div>

<div align="center">

[![Install in Claude Desktop](https://img.shields.io/badge/Install_in-Claude_Desktop-D97757?style=for-the-badge&logo=anthropic&logoColor=white)](https://github.com/cyanheads/pokeapi-mcp-server/releases/latest/download/pokeapi-mcp-server.mcpb) [![Install in Codex](https://img.shields.io/badge/Install_in-Codex-000000?style=for-the-badge&logo=data%3Aimage%2Fsvg%2Bxml%3Bbase64%2CPHN2ZyByb2xlPSJpbWciIHZpZXdCb3g9IjAgMCAyNCAyNCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48dGl0bGU%2BT3BlbkFJPC90aXRsZT48cGF0aCBmaWxsPSJ3aGl0ZSIgZD0iTTIyLjI4MTkgOS44MjExYTUuOTg0NyA1Ljk4NDcgMCAwIDAtLjUxNTctNC45MTA4IDYuMDQ2MiA2LjA0NjIgMCAwIDAtNi41MDk4LTIuOUE2LjA2NTEgNi4wNjUxIDAgMCAwIDQuOTgwNyA0LjE4MThhNS45ODQ3IDUuOTg0NyAwIDAgMC0zLjk5NzcgMi45IDYuMDQ2MiA2LjA0NjIgMCAwIDAgLjc0MjcgNy4wOTY2IDUuOTggNS45OCAwIDAgMCAuNTExIDQuOTEwNyA2LjA1MSA2LjA1MSAwIDAgMCA2LjUxNDYgMi45MDAxQTUuOTg0NyA1Ljk4NDcgMCAwIDAgMTMuMjU5OSAyNGE2LjA1NTcgNi4wNTU3IDAgMCAwIDUuNzcxOC00LjIwNTggNS45ODk0IDUuOTg5NCAwIDAgMCAzLjk5NzctMi45MDAxIDYuMDU1NyA2LjA1NTcgMCAwIDAtLjc0NzUtNy4wNzI5em0tOS4wMjIgMTIuNjA4MWE0LjQ3NTUgNC40NzU1IDAgMCAxLTIuODc2NC0xLjA0MDhsLjE0MTktLjA4MDQgNC43NzgzLTIuNzU4MmEuNzk0OC43OTQ4IDAgMCAwIC4zOTI3LS42ODEzdi02LjczNjlsMi4wMiAxLjE2ODZhLjA3MS4wNzEgMCAwIDEgLjAzOC4wNTJ2NS41ODI2YTQuNTA0IDQuNTA0IDAgMCAxLTQuNDk0NSA0LjQ5NDR6bS05LjY2MDctNC4xMjU0YTQuNDcwOCA0LjQ3MDggMCAwIDEtLjUzNDYtMy4wMTM3bC4xNDIuMDg1MiA0Ljc4MyAyLjc1ODJhLjc3MTIuNzcxMiAwIDAgMCAuNzgwNiAwbDUuODQyOC0zLjM2ODV2Mi4zMzI0YS4wODA0LjA4MDQgMCAwIDEtLjAzMzIuMDYxNUw5Ljc0IDE5Ljk1MDJhNC40OTkyIDQuNDk5MiAwIDAgMS02LjE0MDgtMS42NDY0ek0yLjM0MDggNy44OTU2YTQuNDg1IDQuNDg1IDAgMCAxIDIuMzY1NS0xLjk3MjhWMTEuNmEuNzY2NC43NjY0IDAgMCAwIC4zODc5LjY3NjVsNS44MTQ0IDMuMzU0My0yLjAyMDEgMS4xNjg1YS4wNzU3LjA3NTcgMCAwIDEtLjA3MSAwbC00LjgzMDMtMi43ODY1QTQuNTA0IDQuNTA0IDAgMCAxIDIuMzQwOCA3Ljg3MnptMTYuNTk2MyAzLjg1NThMMTMuMTAzOCA4LjM2NCAxNS4xMTkyIDcuMmEuMDc1Ny4wNzU3IDAgMCAxIC4wNzEgMGw0LjgzMDMgMi43OTEzYTQuNDk0NCA0LjQ5NDQgMCAwIDEtLjY3NjUgOC4xMDQydi01LjY3NzJhLjc5Ljc5IDAgMCAwLS40MDctLjY2N3ptMi4wMTA3LTMuMDIzMWwtLjE0Mi0uMDg1Mi00Ljc3MzUtMi43ODE4YS43NzU5Ljc3NTkgMCAwIDAtLjc4NTQgMEw5LjQwOSA5LjIyOTdWNi44OTc0YS4wNjYyLjA2NjIgMCAwIDEgLjAyODQtLjA2MTVsNC44MzAzLTIuNzg2NmE0LjQ5OTIgNC40OTkyIDAgMCAxIDYuNjgwMiA0LjY2ek04LjMwNjUgMTIuODYzbC0yLjAyLTEuMTYzOGEuMDgwNC4wODA0IDAgMCAxLS4wMzgtLjA1NjdWNi4wNzQyYTQuNDk5MiA0LjQ5OTIgMCAwIDEgNy4zNzU3LTMuNDUzN2wtLjE0Mi4wODA1TDguNzA0IDUuNDU5YS43OTQ4Ljc5NDggMCAwIDAtLjM5MjcuNjgxM3ptMS4wOTc2LTIuMzY1NGwyLjYwMi0xLjQ5OTggMi42MDY5IDEuNDk5OHYyLjk5OTRsLTIuNTk3NCAxLjQ5OTctMi42MDY3LTEuNDk5N1oiLz48L3N2Zz4%3D)](https://developers.openai.com/codex/mcp) [![Install in GitHub Copilot](https://img.shields.io/badge/Install_in-GitHub_Copilot-000000?style=for-the-badge&logo=githubcopilot&logoColor=white)](https://vscode.dev/redirect?url=vscode:mcp/install?%7B%22name%22%3A%22pokeapi-mcp-server%22%2C%22command%22%3A%22npx%22%2C%22args%22%3A%5B%22-y%22%2C%22%40cyanheads%2Fpokeapi-mcp-server%22%5D%7D)

[![Framework](https://img.shields.io/badge/Built%20on-@cyanheads/mcp--ts--core-67E8F9?style=flat-square)](https://www.npmjs.com/package/@cyanheads/mcp-ts-core)

</div>

<div align="center">

**Public Hosted Server:** [https://pokeapi.caseyjhand.com/mcp](https://pokeapi.caseyjhand.com/mcp)

</div>

---

## Overview

Look up Pokémon game data from PokéAPI. Compare selected stats across forms, find moves by type or damage class, and check how a dual typing changes a matchup. A full Pokémon profile includes abilities, evolution paths, sprites and wild held items.

### Tools

| Tool | Description |
|:-----|:------------|
| `pokeapi_get_pokemon` | Full Pokémon dossier or selected sections, including stats, breeding, evolution, history and wild held items |
| `pokeapi_get_type_matchups` | Computed offensive and defensive type effectiveness for one type, two types, or a Pokémon, with correctly composed dual-type matchups, current or as of an earlier generation |
| `pokeapi_get_move` | Move stats, battle effects, historical values, learners and the TM, TR or HM that teaches the move per version group |
| `pokeapi_get_ability` | Ability details — effect text and the Pokémon that have it, with hidden-ability flag and slot |
| `pokeapi_get_item` | Item effects, prices, Fling, wild holders by game and the move a TM, TR or HM teaches per version group |
| `pokeapi_get_nature` | Nature details — stat boost/penalty and berry flavor preferences; lists all 25 when called without an identifier |
| `pokeapi_find_pokemon` | Filter Pokémon by generation, type, pokédex, or egg group, with name-token matching and pagination |
| `pokeapi_find_moves` | Find moves by current type, damage class or generation of introduction, with name filtering and pagination |

### Resources

| Resource | Description |
|:---|:---|
| `pokeapi://pokemon/{identifier}` | Pokémon dossier by name or PokéAPI Pokémon-record ID — same payload as `pokeapi_get_pokemon` without moves |
| `pokeapi://type/{typeName}` | Type damage relations — raw multiplier table, offensive and defensive |

All resource data is also reachable via tools.

### Prompt

Request `pokeapi_team_builder` through your client's prompt picker with required arguments `lead`, `opponent`, and `opponent_kind` (`pokemon` or `type`). For example, the MCP `prompts/get` parameters are:

```json
{
  "name": "pokeapi_team_builder",
  "arguments": { "lead": "charizard", "opponent": "aerodactyl", "opponent_kind": "pokemon" }
}
```

For a type opponent, use `"opponent": "electric", "opponent_kind": "type"`. Retrieval returns instructions; the client then calls the existing tools to propose up to six verified members including the lead. The workflow asks for game/format restrictions and separates type-chart and base-stat observations from recommendations. It does not establish battle turn order, game legality, or guaranteed counters; a type opponent has no individual Speed.

---

## Capability reference

Record IDs accept positive decimal digits, optional leading zeros and a leading `#` (`#0025` resolves to `25`). Use `%23` in a resource URI. Signed, grouped and decimal strings such as `25.0` are invalid IDs.

On Pokémon, moves and items, `version_group` accepts a group name or a unique game title such as `Legends: Z-A`. A blank value has the same effect as omission. An `invalid_version_group` error lists the accepted names when available. If a title needs the catalog and PokéAPI cannot supply it, retry when the service is available.

### `pokeapi_get_pokemon` <sub>tool</sub>

- Accepts a name (including display spellings such as `Mr. Mime`) or numeric PokéAPI Pokémon-record ID as `identifier`; an unknown entry returns `not_found`. A species name resolves to its default variety (`deoxys` returns `deoxys-normal`, with `resolvedFromSpecies: "deoxys"`).
- Returns stats, types, ability effects, sprites, evolution chain (every `evolutionDetails` alternative), varieties, capture and growth rates, gender ratio, and legendary/mythical flags in one dossier.
- Omit `sections` for the full dossier. Select any of `stats`, `breeding`, `dex`, `history`, `abilities`, `evolution`, `sprites`, `varieties` and `heldItems`. For example, `{"identifier":"garchomp","sections":["stats","breeding"]}` skips evolution and ability requests. `[]` keeps identity, types, generation, notices, the selected section names and independent move fields. Repeated sections appear once.
- `heldItems` lists each item with its game versions and rarity percentages. `null` means unknown and `[]` means no entries were recorded. Chansey holds a Lucky Egg in Platinum at 5%.
- Each evolution stage's `trigger`, `minLevel`, `item`, and `condition` summarize its first `isDefault` alternative, else its first; `condition` lists every populated requirement of that alternative as comma-separated phrases. `evolutionDetails` holds every alternative with its full requirements.
- `pastTypes`, `pastAbilities`, and `pastStats` hold the earlier-generation typing, ability slots, and base stats and effort yields as PokéAPI records them, oldest first, each tagged `throughGeneration`. `pastTypes` entries are complete; `pastAbilities` and `pastStats` list only what changed, and a slot or stat an entry omits takes its value from the next later entry that lists it, else the current data. Generation I lists `special` as its own stat with effort 0.
- `id` preserves Pokémon-record identity, including forms. `speciesId` is the National Pokédex number; `pokedexNumbers` lists Pokédex entries as `{ pokedex, entryNumber }`. Breeding data includes nullable `hatchCounter` and `baseHappiness`, plus `isBaby`. Alolan Raichu keeps record ID 10100 while reporting species ID 26.
- `include_moves` (default `false`) adds each move's learn methods, levels, and `versionGroup`, selecting the latest group per move and method by PokéAPI's chronology. Distinct levels within that group are retained. `moveCount` always counts distinct moves across all groups.
- A nonblank `version_group` (such as `scarlet-violet`) implies move inclusion and selects that group's recorded methods and levels. A known group with no moves returns an empty list and a notice; an unknown group returns `invalid_version_group`. If default-summary chronology metadata is unavailable, a notice identifies the fallback to each move and method's last group in source order.
- Within `dex`, `game_version` selects English flavor text independently of moves, by PokéAPI version name or in-game title (`omega-ruby`, `Fire Red`, `Let's Go, Pikachu!`); a blank value counts as omitted. `flavorTextVersion` names its source. A missing match, including an unknown version, keeps the successful dossier and reports the fallback to the last English entry in PokéAPI source order. Both text fields are null when no English entry exists. A soft hyphen before a line break rejoins its word.

---

### `pokeapi_get_type_matchups` <sub>tool</sub>

- Requires exactly one of `type` or `pokemon` (name or PokéAPI Pokémon-record ID); unknown entries return `not_found`, and an unknown part of a two-type `type` is named in the error.
- `type` is one string naming one type or two, separated by whitespace, `/`, `,`, or `+` (`water/ground`, `Fire, Flying`); a repeated type collapses to one, and three or more return `invalid_input`. Two types compose their defense as a dual-type Pokémon does, and `queryType` stays `type`.
- Species names resolve to their default variety (`deoxys` uses `deoxys-normal`); `resolvedPokemon` and `resolvedFromSpecies` report the match and are null for direct type queries.
- Returns `offensiveByType` (each resolved type's attacking relations, keyed by type, present for single types too), `offensiveRelations` (the same relations for one type, null for two), and `defensiveMatchups`, with dual-type defenses composed and immunity taking precedence.
- `composedMultipliers` carries 0, 0.25, 0.5, 1, 2, or 4 per attacking type; absent types also deal 1×.
- `generation` (a name such as `generation-v`, an in-game name such as `Generation V`, or a number, the grammar of `pokeapi_find_pokemon`) answers as of that generation: type relations, and a Pokémon's typing from its `pastTypes`, as they stood then, without types introduced later. The `generation` output echoes the canonical name and is null for current data. An unknown value returns `invalid_generation`; a type or Pokémon form introduced after the generation returns `not_in_generation` naming its generation. PokéAPI records no damage relations for stellar, shadow, or unknown, so those types come back empty.

---

### `pokeapi_get_move` <sub>tool</sub>

- Accepts a move name (such as `King’s Shield`) or numeric ID; an unknown entry returns `not_found`.
- Returns type, damage class, power, accuracy, PP, priority, target, stat changes, and secondary-effect chance, plus full and short English effect text. `power` and `accuracy` are null when the move has none, including where PokéAPI lists a placeholder 0.
- `generation` identifies when the move debuted. `meta` reports category, ailment, raw chances, critical-hit rate, drain, healing, and hit and turn ranges. Missing metadata is `null`. A raw chance of zero can accompany a guaranteed effect on a successful hit, as with Thunder Wave. Read the effect text for conditions.
- Each `pastValues` row reports values **before** the named version group. Thunderbolt had 95 power before `x-y`. Null fields have no previous value recorded at that boundary. Explicit zeros are retained. A `version_group` filter affects only machine rows.
- When PokéAPI has no English effect description, `effectText` falls back to the latest English in-game text, named by `effectTextVersionGroup` (null for PokéAPI's own description or when there is no text); `shortEffectText` is then null.
- `statChanges` lists the stage changes PokéAPI records; it does not say whether they land on the user or the target, or under what condition, so read `effectText` for both.
- `machines` lists the TM, TR, or HM that teaches the move per version group, in upstream order, as `{ versionGroup, item }`. `version_group` (such as `scarlet-violet`) limits the rows to one group; an unknown group returns `invalid_version_group`, and a known group with no row returns an empty list and a notice. A row whose machine record failed, ran late, or was skipped while PokéAPI rate-limits requests has a null `item` and a notice in `notices`.
- `include_learners` (default `false`) adds the list of Pokémon that can learn the move. `learnersIncluded` distinguishes an unrequested list from a requested list with no known learners.

---

### `pokeapi_get_ability` <sub>tool</sub>

- Accepts an ability name or numeric ID
- Returns full and short English effect text, the generation introduced, and every Pokémon that has the ability, with its hidden-ability flag and slot
- `not_found` when the identifier resolves to no ability

---

### `pokeapi_get_item` <sub>tool</sub>

- Accepts an item name (such as `Poké Ball`) or numeric ID
- Returns category, Fling power and effect (`flingEffect`), attributes, sprite URL, effect text and the `heldByPokemon` name list. `heldBy` pairs each holder with version-specific rarity percentages, independent of `version_group`. Missing data is `null` and a recorded empty list is `[]`.
- When PokéAPI has no English effect description, `effectText` falls back to the latest English in-game text, named by `effectTextVersionGroup`. Placeholder text (`N/A`, rows of dashes, unfilled game-text variables) is skipped, so those items keep no effect text.
- `machines` lists the move a TM, TR, or HM teaches per version group as `{ versionGroup, move }`, in upstream order; it is empty for other items. `version_group` limits the rows to one group and behaves as on `pokeapi_get_move`. A machine's effect text is one description for every version group and can name a different move than a given row, so read the rows for a particular game.
- `prices` lists every version/currency row (`versionGroup`, `currency`, `purchasePrice`, `sellPrice`); null means not purchasable/sellable there, and an empty list means no price records. `cost` is the legacy Pokédollar cost, or null.
- `not_found` when the identifier resolves to no item

---

### `pokeapi_get_nature` <sub>tool</sub>

- `identifier` (name or ID 1–25) is optional — omit it to return all 25 natures at once (`isListAll: true`)
- Each entry carries the boosted stat, reduced stat, and liked/disliked berry flavor — all null for the 5 neutral natures
- `not_found` when a provided identifier resolves to no nature

---

### `pokeapi_find_pokemon` <sub>tool</sub>

- Combine `generation`, `type`, `pokedex` and `egg_group` with AND. Within a category, `query` matches every whitespace-separated token in any order after folding display spellings (`Mr. Mime`, `Flabébé`, `Nidoran♀`). Digits in a query are literal substrings. Queries are limited to 100 characters. A nonblank query that folds to no tokens returns `invalid_filter`, as does an unknown category value. The latter lists valid names when available.
- Egg groups accept in-game names such as `Field`, `Water 1`, and `Amorphous`; `appliedFilters` reports their canonical PokéAPI names. Regions with multiple dexes need a specific `pokedex`, such as `original-sinnoh` or `extended-sinnoh`.
- Returns `id` and `name` entries for follow-up `pokeapi_get_pokemon` calls, with `totalCount` before paging. Type-only searches include forms; generation, pokédex, and egg-group filters return species. A `pokedex` filter also returns each species' regional `entryNumber` and sorts by that number before paging, including mixed-filter searches. Searches without a dex retain PokéAPI ID order.
- `appliedFilters` echoes the filters, query tokens, `limit`, and `offset` that were applied. A call with no category returns no entries and a notice saying one is required.
- `limit` (default 50) and `offset` (default 0) paginate the filtered set. A page past the last match keeps `totalCount` and advises `offset: 0`; zero matches advise relaxing the filters.

---

### `pokeapi_find_moves` <sub>tool</sub>

- Supply at least one of `type`, `damage_class` (`physical`, `special` or `status`) and `generation`. Type and damage class are current. Generation is when the move debuted. All supplied categories must match.
- `{"type":"electric","damage_class":"special","query":"bolt"}` finds moves including `thunderbolt`. Pass a returned `name` or `id` to `pokeapi_get_move`. IDs can have gaps, including Shadow moves starting at 10001.
- `moves` is ordered by ID. `shown` counts this page and `totalCount` counts all matches. `query`, `limit`, `offset`, `appliedFilters`, `invalid_filter` and notices follow `pokeapi_find_pokemon`. Without a category, the result is empty with guidance.

---

### `pokeapi://pokemon/{identifier}` <sub>resource</sub>

- Returns all nine sections of `pokeapi_get_pokemon` with `include_moves` fixed to `false`, including `heldItems`, `pastTypes`, `pastAbilities` and `pastStats`.
- `identifier` is a name or PokéAPI Pokémon-record ID, including form IDs; a species name resolves to its default variety. URI variables are percent-decoded once: `pokeapi://pokemon/mr%2Dmime` resolves to Mr. Mime. Malformed escapes return a validation error; double-encoded values remain misses
- `not_found` when the identifier matches no Pokémon record and no species

---

### `pokeapi://type/{typeName}` <sub>resource</sub>

- Returns the raw offensive and defensive damage-relation multiplier table for one type
- `typeName` is a PokéAPI type name; URI variables are percent-decoded once, so `pokeapi://type/f%69re` resolves to Fire
- `not_found` when the type name doesn't exist in PokéAPI

---

## Features

Built on [`@cyanheads/mcp-ts-core`](https://github.com/cyanheads/mcp-ts-core): stdio and Streamable HTTP transports, pluggable auth (`none` / `jwt` / `oauth`), swappable storage (`in-memory`, `filesystem`, `Supabase`, `Cloudflare KV/R2/D1`), structured logging with optional OpenTelemetry tracing.

PokéAPI-specific:

- Keyless and read-only — no API key, no auth, no configuration required to run
- Each tool or resource call shares a 50-second deadline across PokéAPI requests, response bodies, retries and waits. A rate limit that requires a longer wait returns immediately. Machine, move chronology and catalog lookups keep their shorter three-second budgets within that deadline.
- Aggressive caching — PokéAPI data is static game data; responses are cached with a configurable TTL (default 6 h) to respect PokéAPI's fair-use policy
- Name matching folds case, accents, apostrophes, periods and colons. Spaces, Unicode dash punctuation, underscores and commas in names map to hyphens. `♀` and `♂` map to `-f` and `-m`. Canonical double hyphens are preserved. Record names must fit in 100 characters and use only `a`–`z`, digits or hyphens. Invalid names return `not_found` before a record request. A search can still read a category catalog to explain `invalid_filter`.
- English-first — `effect_entries` and `flavor_text_entries` are always filtered to `language.name === 'en'`; absent entries surface as `null` rather than a foreign-language string

Agent-friendly output:

- Dual-type composition — `pokeapi_get_type_matchups` computes the effective matchup matrix from raw damage relations, so agents get a direct answer rather than raw tables to multiply
- Variant surface — `pokeapi_get_pokemon` lists all form variants so agents can identify and re-call with specific forms (Alolan, Galarian, Mega, Gigantamax)
- Nullable details — missing descriptions, sprites, holders, and learners are stated explicitly in text and structured results rather than omitted

---

## Getting started

Connect to the hosted instance, no install:

```sh
claude mcp add --transport http pokeapi-mcp-server https://pokeapi.caseyjhand.com/mcp
```

Or run it locally:

```sh
claude mcp add pokeapi-mcp-server -- npx -y @cyanheads/pokeapi-mcp-server
```

For other clients, add this to the MCP config file:

```json
{
  "mcpServers": {
    "pokeapi-mcp-server": {
      "command": "npx",
      "args": ["-y", "@cyanheads/pokeapi-mcp-server"]
    }
  }
}
```

No API key is required. For Docker or a source build, see [Running the server](#running-the-server).

---

## Configuration

| Variable | Description | Default |
|:---------|:------------|:--------|
| `POKEAPI_BASE_URL` | PokéAPI base URL — override for local mirrors or proxies. | `https://pokeapi.co/api/v2` |
| `POKEAPI_CACHE_TTL_SECONDS` | How long to cache PokéAPI responses (seconds). | `21600` (6 h) |
| `POKEAPI_REQUEST_TIMEOUT_MS` | Per-attempt timeout in milliseconds, within the shared 50-second call deadline. | `10000` |
| `MCP_TRANSPORT_TYPE` | Transport: `stdio` or `http`. | `stdio` |
| `MCP_SESSION_MODE` | HTTP session mode: `auto`, `stateful`, or `stateless`. | `stateless` |
| `MCP_HTTP_PORT` | Port for HTTP server. | `3010` |
| `MCP_AUTH_MODE` | Auth mode: `none`, `jwt`, or `oauth`. | `none` |
| `MCP_LOG_LEVEL` | Log level (RFC 5424). | `info` |
| `LOGS_DIR` | Directory for log files (Node.js only). | `<project-root>/logs` |
| `LOG_TOOL_FAILURE_PAYLOADS` | Log failed-call input and result, redacted by key name and capped at `LOG_TOOL_FAILURE_PAYLOAD_MAX_BYTES` (default `16384`). Secrets inside free-form values are not redacted. | `false` |
| `OTEL_ENABLED` | Enable [OpenTelemetry instrumentation](https://github.com/cyanheads/mcp-ts-core/tree/main/docs/telemetry). | `false` |
| `MCP_USAGE_REPORTING` | **Off unless set to `true`.** Send the server's author a daily summary of tool-call counts, failure types, and latency. Excludes argument values, results, and error messages. Respects `DO_NOT_TRACK`. See [Usage reports](#usage-reports). | Unset (off) |
| `OTEL_EXPORTER_OTLP_LOGS_ENDPOINT` | OTLP log export endpoint. | Unset |

See [`.env.example`](./.env.example) for the full list of optional overrides.

### Usage reports

Usage reports are **off by default**. Set `MCP_USAGE_REPORTING=true` to opt in. Setting `DO_NOT_TRACK` to any value except `0`, `false`, `no`, or `off` keeps reports off.

Once a day and at shutdown, the server sends tool-call counts, failure types, latency, server and runtime versions, OS, and CPU architecture to `https://telemetry.cyanheads.com/v1/reports`. A keyed hash of a random ID identifies the installation. Reports exclude argument values, results, error messages, environment values, and hostnames. Set `MCP_USAGE_REPORTING_ENDPOINT` to use your own receiver. [Full report format](https://github.com/cyanheads/mcp-ts-core/blob/main/framework-skills/api-telemetry/SKILL.md#usage-reports).

### Self-hosting for high-volume use

PokéAPI's [Fair Use Policy](https://pokeapi.co/docs/v2#fairuse) asks consumers to cache aggressively and points high-volume deployments toward running a local instance. This server already caches responses for 6 hours by default (`POKEAPI_CACHE_TTL_SECONDS`), which covers most workloads. For hosted or batch-heavy deployments, run the [official PokéAPI Docker image](https://github.com/PokeAPI/pokeapi) locally and point `POKEAPI_BASE_URL` at it — the server switches transparently.

---

## Running the server

### Local development

Requires [Bun v1.4.4](https://bun.sh/) or higher (or Node.js v24+).

```sh
git clone https://github.com/cyanheads/pokeapi-mcp-server.git
cd pokeapi-mcp-server && bun install
cp .env.example .env   # optional overrides; no API key required
```

- **Build and run:**

  ```sh
  bun run rebuild

  bun run start:stdio
  # or
  bun run start:http
  ```

- **Run checks and tests:**

  ```sh
  bun run devcheck   # Lint, format, typecheck, security
  bun run test       # Offline Vitest suite with deterministic fetch fixtures
  bun run lint:mcp   # Validate MCP definitions against spec
  ```

### Docker

```sh
docker run --rm -p 3010:3010 ghcr.io/cyanheads/pokeapi-mcp-server:latest
```

The image defaults to HTTP transport, stateless session mode, and logs to `/var/log/pokeapi-mcp-server`. For stdio, run `docker run -i --rm -e MCP_TRANSPORT_TYPE=stdio ghcr.io/cyanheads/pokeapi-mcp-server:latest`. To build locally, run `docker build -t pokeapi-mcp-server .`; add `--build-arg OTEL_ENABLED=false` to omit OpenTelemetry peer dependencies.

---

## Project structure

| Path | Purpose |
|:-----|:--------|
| `src/index.ts` | `createApp()` entry point — registers tools, resources, prompts, and inits services. |
| `src/config/` | Server-specific env var parsing with Zod (`server-config.ts`). |
| `src/mcp-server/tools/` | Tool definitions (`*.tool.ts`). |
| `src/mcp-server/resources/` | Resource definitions (`*.resource.ts`). |
| `src/mcp-server/prompts/` | Pure prompt templates (`*.prompt.ts`). |
| `src/services/pokeapi/` | `PokeApiService` — typed fetch methods, caching, retry, timeout. |
| `tests/` | Vitest test suite mirroring `src/`. |

---

## Development guide

See [`CLAUDE.md`](./CLAUDE.md) for development guidelines and architectural rules. The short version:

- Handlers throw, framework catches — catch typed upstream errors only to map a declared `errors[]` contract with `ctx.fail(...)`
- Use `ctx.log` for request-scoped logging, `ctx.state` for tenant-scoped storage (and caching)
- Register new tools, resources, and prompts in the `createApp()` arrays in `src/index.ts`
- Wrap external API calls: validate raw → normalize to domain type → return output schema; never fabricate missing fields

---

## Contributing

Issues are welcome. Run checks and tests before submitting:

```sh
bun run devcheck
bun run test
```

---

## License

Apache-2.0 — see [LICENSE](LICENSE) for details.
