# Requirements Alerts, Pending Actions & Engineering Briefing

> Load this reference when answering "what remains / what should I do next" in Requirements, running `"Resolvamos las alertas de requisitos de este proyecto"`, or formatting structured requirement status briefings.

## 1. Requirements Pending Actions (`get_requirements_context`)

- For "what remains / what should I do next" in Requirements, read `get_requirements_context({ projectId, sections: ["pending_actions"] })` (returned as `pendingActions` with stable action IDs, capability, `coverage`, `sourcesStatus`, and `partialErrors` including `CROSS_MODULE_STALE` / `CROSS_MODULE_MISSING` / `CROSS_MODULE_UNKNOWN`) instead of rebuilding state from scattered findings, reviews, tasks, and proposals.
- Never claim zero blockers without paginating the full collection on the same revision (`offset`/`limit` vs `total` and `nextStepActionId`), separating review counts from blocking errors.
- In `STALE`/`MISSING`, authoritative operational actions (suspect relations, open SysDef items) remain visible with explicit partial coverage/freshness.
- READ never triggers COMPUTE (never run `check_fsd_readiness` in a read-only query when `readiness` is already `FRESH`), and G2/G3/G4 still require `FRESH` evidence.
- After resolving an `open_item` via `resolve_requirement_issue`, re-read `description` and `verification.plan` so residual contradictions stay visible until aligned.

## 2. User-Facing Requirements Briefing Structure

Structure user-facing summaries into four clearly separated parts in plain engineering language:

1. **Decisión y bloqueos actuales:** what can proceed vs. what blocks design/baseline.
2. **Evidencia o datos faltantes:** missing specs, quotes, profiles, stale evaluations.
3. **Ensayos físicos / de banco pendientes:** always state explicitly what physical/lab verification remains pending or unplanned — never omit bench tests or merge them into missing data.
4. **Gestión administrativa:** drafts, reviews, human approvals.

Formatting rules:
- Omit empty zero lists and hide internal MCP plumbing.
- **Never embed internal rule codes (`REQ-Q*`, `PIN-*`, `XMOD-*`, `CROSS_MODULE_*`), raw JSON status enums (`overallStatus`, `designReadiness`, `releaseAlignmentReadiness`), or full snapshot/evaluation UUIDs in the main engineering prose.**
- Place structured identifiers and snapshot references exclusively in a compact trailing **Diagnóstico interno / trazabilidad** section so the main body reads cleanly on its own.

## 3. Guided Resolution Flow (`"Resolvamos las alertas de requisitos de este proyecto"`)

1. Confirm project/permissions via `get_workspace_info`, then read the canonical `pending_actions` projection (never rebuild it from scattered findings) and inspect its freshness/coverage (`partialErrors`/`sourcesStatus` — unknown is never zero).
2. Follow the active execution mode (`Guided` vs `Bounded Autonomous`; explain engineering rationale and confirm before each Guided write).
3. Resolve technically determinable items via `resolve_requirement_issue` (`edit`, mandatory `expectedVersion` + `idempotencyKey`: assumptions, open items, semantic observations — only through that tool, never `record_semantic_review` — suspect relations, system questions/conditions; always with typed evidence linkage).
4. Prepare human confirmations (`stakeholder_prepare`, `baseline_prepare`, `waiver_prepare` — preparation only, never decisions; materialize only the snapshot each variant requires: `requirements/overview` for `baseline_prepare`, readiness for `waiver_prepare`, per `autoeda-requirements`).
5. Re-evaluate **once per coherent block** with `check_fsd_readiness` (never after each individual resolution, never `force: true` by default) and hand the engineer only the remaining human decisions.
6. Cross-module impacts (`cross_module_finding`, G4) route to their owning module/entity without reopening approved specifications automatically.

Detail of the correction handoff and circuit breaker `CB-4` lives in `autoeda-requirements`.
