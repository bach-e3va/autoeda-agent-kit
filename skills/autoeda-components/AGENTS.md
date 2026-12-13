# AGENTS.md — AutoEDA Components

Read `SKILL.md` first (and `autoeda-mcp` for shared MCP v3 rules).

## Rules

- Read `get_supplier_snapshot`, `get_bom`, and `get_entities({ projectId, type: "component" })` before querying external suppliers.
- Use `refresh_supplier_parts` (1–5 requests) for live LCSC/JLCPCB checks; never treat `null` stock as `0` or mark non-`LIVE` parts commercially verified.
- Verify replacement deltas via `analyze_impact({ kind: "replacement", ... })` and persist selections coherently via `create_proposal`, `mutate_project`, or `submit_technical_evidence`.
- Recompute BOM/validation explicitly after changes (`compute_context({ projectId, module: "bom" })`, `validate_project({ projectId, module: "components" })`).
