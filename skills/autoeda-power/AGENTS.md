# AGENTS.md — AutoEDA Power

Read `SKILL.md` first (and `autoeda-mcp` for shared MCP rules).

## Rules

- Verify local guide version and supported topologies against the current catalog and contracts. Resolve discrepancies using independent physical calculations and primary evidence.

- Read `get_power_budget` (or `compute_context({ projectId, module: "power" })` if `MISSING`/`STALE`), `get_architecture_overview`, and `get_bom` before proposing power changes.
- Never fabricate efficiency curves, thermal ratings, or current limits; attach verifiable provenance via `submit_technical_evidence` (`targetKind: "power"`).
- Recompute `compute_context({ projectId, module: "power" })` / `validate_project({ projectId, module: "power" })` explicitly after edits (`PWR-001..PWR-036`).
