# AGENTS.md — AutoEDA Workflow

Read `SKILL.md` first (and `autoeda-mcp` for shared MCP v4 rules).

## Rules

- Act as the engineering workflow coordinator above specialized skills; never duplicate `@autoeda/engineering` rules, calculations, or storage.
- Check `get_workspace_info` first and distinguish read-only analysis/audits from authorized proposals (`create_proposal`) or edits (`mutate_project` with `edit`).
- Treat AutoEDA D1 as the sole persistent project state across sessions and agents; recover only needed summaries (`compact: true`, `detail: "summary"` — mandatory on `get_power_budget` — `includeIcd: false, includeFindings: false` on `get_architecture_overview`, filtered `get_supplier_snapshot`) and never invent fake state entities.
- Avoid redundant Worker compute: never pass `force: true` on `FRESH` snapshots, and never follow `compute_context(architecture|power)` with `validate_project` on the same module (`components` uses `validate_project({ module: "components" })`).
- Never self-approve human gates (`Aprobado`, `human_verified`, FSD and PDR baselines, Trade Study selections, pin revisions, `sync_diff_sets`, `waived`, `fw_test_case` `passed`, task assignment).
- Load `references/*.md` and specialized skills progressively on demand; stop as soon as the requested goal has sufficient evidence.
- For Requirements readiness, read `get_requirements_context({ projectId, sections: ["readiness"] })` and trust its envelope `status`; on resume, reuse `FRESH` evaluations and evaluate before writing only when the decision depends on the result (detail in `SKILL.md` §5 and `autoeda-requirements`).
