# pokeapi-mcp-server - Directory Structure

Generated on: 2026-12-20 02:31:17

```text
pokeapi-mcp-server/
├── .claude-plugin/
│   └── plugin.json
├── .codex-plugin/
│   ├── mcp.json
│   └── plugin.json
├── .github/
│   ├── ISSUE_TEMPLATE/
│   │   ├── bug_report.yml
│   │   ├── config.yml
│   │   └── feature_request.yml
│   ├── workflows/
│   │   └── codeql.yml
│   ├── CODE_OF_CONDUCT.md
│   ├── CONTRIBUTING.md
│   ├── FUNDING.yml
│   └── SECURITY.md
├── .vscode/
│   ├── extensions.json
│   └── settings.json
├── changelog/
│   ├── 0.1.x/
│   ├── 0.2.x/
│   ├── 0.3.x/
│   ├── 0.4.x/
│   └── template.md
├── docs/
│   ├── design.md
│   └── idea.md
├── framework-skills/
│   ├── add-app-tool/
│   │   └── SKILL.md
│   ├── add-prompt/
│   │   └── SKILL.md
│   ├── add-resource/
│   │   └── SKILL.md
│   ├── add-service/
│   │   └── SKILL.md
│   ├── add-skill/
│   │   └── SKILL.md
│   ├── add-test/
│   │   └── SKILL.md
│   ├── add-tool/
│   │   └── SKILL.md
│   ├── api-auth/
│   │   └── SKILL.md
│   ├── api-canvas/
│   │   └── SKILL.md
│   ├── api-config/
│   │   └── SKILL.md
│   ├── api-context/
│   │   └── SKILL.md
│   ├── api-errors/
│   │   └── SKILL.md
│   ├── api-linter/
│   │   └── SKILL.md
│   ├── api-mirror/
│   │   └── SKILL.md
│   ├── api-services/
│   │   ├── references/
│   │   │   ├── graph.md
│   │   │   ├── llm.md
│   │   │   └── speech.md
│   │   └── SKILL.md
│   ├── api-telemetry/
│   │   └── SKILL.md
│   ├── api-testing/
│   │   └── SKILL.md
│   ├── api-utils/
│   │   ├── references/
│   │   │   ├── formatting.md
│   │   │   ├── parsing.md
│   │   │   └── security.md
│   │   └── SKILL.md
│   ├── api-workers/
│   │   └── SKILL.md
│   ├── code-simplifier/
│   │   └── SKILL.md
│   ├── design-mcp-server/
│   │   └── SKILL.md
│   ├── field-test/
│   │   └── SKILL.md
│   ├── git-wrapup/
│   │   └── SKILL.md
│   ├── maintenance/
│   │   └── SKILL.md
│   ├── orchestrations/
│   │   ├── workflows/
│   │   │   ├── field-test-fix.md
│   │   │   ├── fix-wrapup-release.md
│   │   │   ├── greenfield-build.md
│   │   │   └── maintenance-release.md
│   │   └── SKILL.md
│   ├── polish-docs-meta/
│   │   ├── references/
│   │   │   ├── agent-protocol.md
│   │   │   ├── package-meta.md
│   │   │   ├── readme.md
│   │   │   └── server-json.md
│   │   └── SKILL.md
│   ├── release-and-publish/
│   │   └── SKILL.md
│   ├── release-pr-review/
│   │   └── SKILL.md
│   ├── report-issue-framework/
│   │   └── SKILL.md
│   ├── report-issue-local/
│   │   └── SKILL.md
│   ├── security-pass/
│   │   └── SKILL.md
│   ├── setup/
│   │   └── SKILL.md
│   ├── techniques/
│   │   ├── references/
│   │   │   └── outline-on-overflow.md
│   │   └── SKILL.md
│   └── tool-defs-analysis/
│       └── SKILL.md
├── scripts/
│   ├── build-changelog.ts
│   ├── build.ts
│   ├── check-dependency-specifiers.ts
│   ├── check-docs-sync.ts
│   ├── check-framework-antipatterns.ts
│   ├── check-skill-versions.ts
│   ├── check-skills-sync.ts
│   ├── clean-mcpb.ts
│   ├── clean.ts
│   ├── devcheck.ts
│   ├── install-otel.ts
│   ├── lint-mcp.ts
│   ├── lint-packaging.ts
│   ├── list-skills.ts
│   ├── prune-musl-packages.ts
│   ├── release-github.ts
│   └── tree.ts
├── skills/
│   └── pokeapi-guide/
│       └── SKILL.md
├── src/
│   ├── config/
│   │   └── server-config.ts
│   ├── mcp-server/
│   │   ├── prompts/
│   │   │   └── definitions/
│   │   │       └── team-builder.prompt.ts
│   │   ├── resources/
│   │   │   └── definitions/
│   │   │       ├── pokemon.resource.ts
│   │   │       └── type.resource.ts
│   │   └── tools/
│   │       ├── definitions/
│   │       │   ├── find-moves.tool.ts
│   │       │   ├── find-pokemon.tool.ts
│   │       │   ├── get-ability.tool.ts
│   │       │   ├── get-item.tool.ts
│   │       │   ├── get-move.tool.ts
│   │       │   ├── get-nature.tool.ts
│   │       │   ├── get-pokemon.tool.ts
│   │       │   └── get-type-matchups.tool.ts
│   │       └── wild-versions.ts
│   ├── services/
│   │   └── pokeapi/
│   │       ├── call-deadline.ts
│   │       ├── dossier-sections.ts
│   │       ├── effect-text.ts
│   │       ├── evolution-chain.ts
│   │       ├── identifiers.ts
│   │       ├── machine-reads.ts
│   │       ├── pokeapi-service.ts
│   │       ├── state-cache.ts
│   │       ├── type-matchups.ts
│   │       ├── types.ts
│   │       ├── upstream-failure.ts
│   │       └── wild-versions.ts
│   └── index.ts
├── tests/
│   ├── fixtures/
│   │   ├── domain-captures.json
│   │   ├── effect-text-captures.json
│   │   ├── generation-captures.json
│   │   ├── generation-fixtures.ts
│   │   ├── handler-fixtures.ts
│   │   ├── machine-captures.json
│   │   ├── README.md
│   │   ├── resolution-captures.json
│   │   └── storage-failures.ts
│   ├── prompts/
│   │   ├── team-builder-registration.test.ts
│   │   └── team-builder.prompt.test.ts
│   ├── resources/
│   │   ├── pokemon.resource.test.ts
│   │   └── type.resource.test.ts
│   ├── scripts/
│   │   └── bundle-runtime.test.ts
│   ├── services/
│   │   ├── call-deadline.test.ts
│   │   ├── effect-text.test.ts
│   │   ├── evolution-chain.test.ts
│   │   ├── machine-reads.test.ts
│   │   ├── pokeapi-service.test.ts
│   │   ├── pokemon-resolution.test.ts
│   │   ├── state-cache.test.ts
│   │   └── upstream-failure.test.ts
│   ├── tools/
│   │   ├── domain-contracts.test.ts
│   │   ├── find-moves.tool.test.ts
│   │   ├── find-pokemon.tool.test.ts
│   │   ├── get-ability.tool.test.ts
│   │   ├── get-item.tool.test.ts
│   │   ├── get-move.tool.test.ts
│   │   ├── get-nature.tool.test.ts
│   │   ├── get-pokemon.tool.test.ts
│   │   ├── get-type-matchups.tool.test.ts
│   │   ├── identifier-contracts.test.ts
│   │   ├── maintenance-contracts.test.ts
│   │   ├── mixed-search-contracts.test.ts
│   │   ├── search-format-contracts.test.ts
│   │   └── species-matchup-contracts.test.ts
│   └── setup.ts
├── .dockerignore
├── .env.example
├── .gitattributes
├── .gitignore
├── .mcpbignore
├── AGENTS.md
├── biome.json
├── bun.lock
├── bunfig.toml
├── CHANGELOG.md
├── CLAUDE.md
├── devcheck.config.json
├── Dockerfile
├── LICENSE
├── manifest.json
├── mcp.json
├── package.json
├── plugin.json
├── README.md
├── server.json
├── tsconfig.build.json
├── tsconfig.json
├── tsconfig.scripts.json
└── vitest.config.ts
```

_Note: This tree excludes files and directories matched by .gitignore and default patterns._
