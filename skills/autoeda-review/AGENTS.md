# AGENTS.md — AutoEDA Review

Read `SKILL.md` first (and `autoeda-mcp` for shared MCP v3 rules).

## Rules

- Reuse `FRESH` reports via `get_validation_report` first; call `validate_project` / `compute_context` only when `MISSING` or `STALE`.
- Treat `STALE`/`MISSING` snapshots, `budget_exhausted`, and `notEvaluableChecks` as incomplete evidence, never as approval or infeasibility.
- Publish findings via `add_comment`, `record_semantic_review`, `manage_task({ action: "suggest", ... })`, and `sync_missing_data_tasks` (against a `FRESH` full-coverage snapshot). Never self-approve or modify project design entities.
- Classify Requirements findings by `gateImpact` G1–G4 and `FRESH` readiness, not by severity. An AI review report is assistive evidence, never human approval or the independent semantic review the backend recognizes; distinguish `technically_resolved` (evidence-backed agent closure) from `valid`/`resolved` (human dictamen) and keep mandatory independent reviews human.
