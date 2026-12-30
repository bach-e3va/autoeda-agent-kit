# AGENTS.md — AutoEDA Power

Read `SKILL.md` first (and `autoeda-mcp` for shared MCP rules).

## Rules

- Verify local guide version and supported topologies against the current catalog and contracts. Resolve discrepancies using independent physical calculations and primary evidence.
- Always pass `detail: "summary"` (or `onlyFindings: true`) to `get_power_budget` and `compute_context({ projectId, module: "power" })` by default (both default to `detail: "full"`). Run `compute_context` only if `MISSING`/`STALE` (never `force: true` on `FRESH`). Load `get_architecture_overview` with `includeIcd: false, includeFindings: false` and `get_bom` only when auditing selected parts.
- Select conversion topologies (`buck`, `boost`, `buck_boost`, `ldo`, `load_switch`, `direct`) using objective voltage/thermal/noise rules (`references/power-budget-methodology.md`); never fabricate efficiency curves, thermal ratings, or current limits, and attach verifiable provenance via `submit_technical_evidence` (`targetKind: "power"`).
- Batch related `power_source`/`power_rail`/`power_load`/`power_mode` entities and `REQ-*` relations via `create_proposal` or `mutate_project`, then verify `PWR-001..PWR-036` with a single `compute_context({ projectId, module: "power", detail: "summary" })` (do not double-compute with `validate_project({ module: "power" })`).
