# AGENTS.md — AutoEDA Components

Read `SKILL.md` first (and `autoeda-mcp` for shared MCP rules and compatibility requirements).

## Rules

- Load context narrowly: `get_entities({ projectId, type: "component" })` (`compact: true`), `get_bom({ projectId, boards, mode, onlyIssues: true })`, and `get_supplier_snapshot` filtered by `entityId`/`lcscCode`; read `get_architecture_overview` with `includeIcd: false, includeFindings: false` only when linking `blockId`.
- Use `refresh_supplier_parts` (1–5 requests, `compact: true`, `bypassCache: false`, `limit: 5` on `search`) for live LCSC/JLCPCB checks; never treat `null` stock as `0` or mark non-`LIVE` parts commercially verified.
- Apply standard derating baselines (IPC-9592B / ECSS-Q-ST-30-11C) and IEC 62402 AML rules (`references/selection-and-aml.md`); register selectable ICs and critical parts in `kind: "group"` entities with `blockId` and `alternativeIds[]`.
- Verify replacement deltas via `analyze_impact({ kind: "replacement", ... })` and persist selections/groups/relations in coherent batches via `create_proposal`, `mutate_project` (<= 10 ops), or `submit_technical_evidence`.
- After edits, verify with `validate_project({ projectId, module: "components" })` (`COMP-*`) and a single-scenario `compute_context({ projectId, module: "bom", boards, mode })` (`BOM-*`); do not call `compute_context({ module: "components" })` or sweep all 10 BOM lot/mode combinations by default.
