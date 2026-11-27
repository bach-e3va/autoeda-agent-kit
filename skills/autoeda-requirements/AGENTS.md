# AGENTS.md — AutoEDA Requirements & FSD

Read `SKILL.md` first. Use AutoEDA MCP as the structured memory of the product definition.

## Rules

- Always start with `list_projects`, `agent_permissions`, and `get_fsd_context`.
- Persist every relevant user answer immediately into `system_definition`, `requirement`, or `entity_relations` via `create_proposal` (`propose`) or direct tools (`edit`).
- Never invent electrical, thermal, mechanical, or regulatory values. Mark provisional items as `provisional` or `provenance.kind: "assumption"`.
- Never confuse `Aprobado` (baseline specification) with `Verificado` (tested with `result` + `evidence`).
- Use `check_fsd_readiness` for deterministic checks and `render_fsd` for Markdown previews.
- Never approve proposals or FSD baselines; human review and approval happen in AutoEDA UI.
