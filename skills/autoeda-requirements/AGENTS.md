# AGENTS.md — AutoEDA Requirements & FSD

Read `SKILL.md` first. Use AutoEDA MCP as the structured memory of the product definition.

## Rules

- Always start with `list_projects`, `agent_permissions`, and `get_fsd_context`.
- Persist every relevant user answer immediately into `system_definition`, `requirement`, or `entity_relations` via `create_proposal` (`propose`) or direct tools (`edit`).
- Never invent electrical, thermal, mechanical, or regulatory values. Mark provisional items as `provisional` or `provenance.kind: "assumption"`.
- Never confuse `state: "Aprobado"` (specification approved for baseline), `implementationStatus` (design/HW/FW progress), `verification.status` (technical verification evidence), and Stakeholder Validation (`list_stakeholder_validations`).
- Agents must never approve requirements (`state: "Aprobado"`), approve semantic reviews (`record_semantic_review` uses `observed`/`pending`), set `verification.status` to `passed`/`waived`, or approve baselines.
- Use `check_fsd_readiness`, `get_requirements_traceability`, and `render_fsd` (with `profile`) for analysis and document previews.

- This distribution requires MCP >= 2.0.0. Follow the compact/explicit evidence contract in SKILL.md, preserve exact global counters, and never infer approval from omitted arrays or an unexecuted validation.
