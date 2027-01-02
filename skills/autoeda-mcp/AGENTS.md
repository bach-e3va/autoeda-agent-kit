# AGENTS.md — AutoEDA MCP

Read `SKILL.md` first. Connect via `https://autoeda-api.bachencode2.workers.dev/mcp` (or `?toolset=<profile>`, e.g. `inspect` for minimal reads) using OAuth 2.1 (`S256` PKCE + CIMD/DCR).

## Rules

- Use `get_pdr_readiness` only when advertised. Never approve a PDR baseline or choose a Trade Study alternative.

- Use remote MCP as the authoritative source. The official optional `autoeda-bridge mcp-local` (`stdio`) router reuses OAuth 2.1 MCP authorization (`~/.autoeda/mcp-oauth.json`) for local preliminary compute (`authoritative: false`); legacy `abridge_*` Bridge credentials apply only to local KiCad/EasyEDA/ESP-IDF folders — never replace D1, use human cookies as technical credentials, write OAuth tokens to configs, or overwrite unrelated MCP servers.
- Install complete skill folders (`SKILL.md`, `AGENTS.md`, `manifest.json`, `references/`).
- Startup in one call via `get_workspace_info` (pass `projectId` if known).
- Respect READ / WRITE / COMPUTE separation, asymmetric projection defaults (`detail: "summary"` on `get_power_budget`/`compute_context(power)`; `includeIcd: false, includeFindings: false` or `includeInterfaceContracts: true` on `get_architecture_overview`; no duplicate `compute_context` + `validate_project` on the same module), `validate_project({ execution: "incremental" })` for 10 ms Free Tier, `idempotencyKey` recovery (7-day replay), and human-only approvals (`submit_technical_evidence` defaults to proposal; `applyDirectly: true` + `edit` required for direct writes). Never set `human_verified`, approve baselines/proposals/revisions, waive findings, or self-assign tasks.
- Keep freshness (`FRESH|STALE|MISSING`), tetravalent verdict (`PASS|FAIL|DATA_REQUIRED|NOT_APPLICABLE`), CSP `solverStatus` (`SEARCH_BUDGET_EXCEEDED` ≠ `PROVEN_UNSAT`), AIAG-VDA AP (`H|M|L`), and `compliance.physicallyVerified` vs. `waived` strictly separate.
- Requires AutoEDA MCP >= 4.0.0; technical requirement resolutions go only through `resolve_requirement_issue` (`edit`, mandatory `expectedVersion` + `idempotencyKey`).
