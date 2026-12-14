# Project Continuity, State Recovery & Decision Logging

> Load this reference when resuming an existing project, taking over from another agent or session, or persisting engineering decisions and open uncertainties in AutoEDA.

## 1. AutoEDA D1 as Cross-Agent Persistent Memory

- AutoEDA's backend (D1) is the **only** persistent source of truth across agents, clients, and sessions.
- **Forbidden anti-patterns:**
  - Do not rely on chat history as authoritative state when resuming work.
  - Do not ask the engineer to re-type requirements, architecture, or component selections already stored in AutoEDA.
  - Do not create fake entities, dummy requirements, or synthetic notes fields solely to store an agent's private scratchpad.

---

## 2. Minimal-Cost State Recovery Protocol

When starting a session or picking up another agent's handoff, recover **only what is needed** for the user's request:

1. **Identity, Permission & Project Scope (1 call):**
   - Call `get_workspace_info({ projectId })` (or `get_workspace_info()` first if `projectId` is unknown).
   - Check `projectPermission` (`read` | `propose` | `edit`) and `project.revisions` if available.
2. **Active Work & Governance State (Targeted Reads):**
   - Check pending/assigned tasks: `get_tasks({ projectId, compact: true })` (or `onlyMine: true` if checking agent assignments).
   - Check pending human decisions: `get_proposals({ projectId, status: "pending" })` to avoid duplicating or colliding with in-flight proposals.
3. **Health & Staleness Snapshot (No Compute Yet):**
   - Call `get_validation_report({ projectId })` (reads materialized report; returns `FRESH`, `STALE`, or `MISSING` without running heavy engines).
   - If looking for unresolved gaps, call `get_validation_report({ projectId, section: "missing_data", compact: true })`.
   - Check `list_relations({ projectId, onlySuspect: true })` when changes have occurred upstream.
4. **Target Domain Context (Only for the Requested Module):**
   - Call only the relevant domain `get_*` tool (`get_requirements_context({ projectId, sections: ["fsd"] })`, `get_architecture_overview`, `get_power_budget`, `get_bom`, `get_pinout_context`, `get_cad_context`, `get_firmware_context`, `get_sync_status`) and `list_comments` on target entities.

---

## 3. Classifying Recovered Project State

Map recovered evidence into five actionable buckets before deciding next steps:

| State Bucket | Where Observed in AutoEDA | Coordinator Interpretation |
|---|---|---|
| **Approved & Current** | `requirement.state === "Aprobado"`, approved `fsd` baseline, `pin_matrix_revisions`, accepted `sync_diff_sets`, `FRESH` snapshot | Treat as binding baseline; never alter silently without explicit change authorization. |
| **Pending Human Decision** | `get_proposals({ status: "pending" })`, `openQuestions`, `draft_observation` semantic reviews, `pending` tasks | Do not re-propose identical changes; work on unblocked dependencies or summarize decisions needed. |
| **Stale / Needs Revalidation** | `status: "STALE"` / `"MISSING"`, `suspect: true` relations, `stalePinsSummary`, `needs_revalidation` in CAD/FW/external links | Recompute affected view (`compute_context` / `validate_project`) or inspect upstream delta before trusting old results. |
| **Missing / Incomplete** | `MissingDataRequest` (`missing_data`), `notEvaluableChecks`, `solver.termination: "budget_exhausted"` | Identify minimum data or source docs needed; keep uncertainties explicit. |
| **Unblocked & Ready** | Independent subsystems or resolution tasks with clear inputs and no pending conflicts | Proceed autonomously within effective permissions. |

---

## 4. Recording Decisions & Uncertainties Using Native Mechanisms

Persist only decisions with real engineering impact—do not log trivial edits:

| Artifact to Persist | Native AutoEDA Mechanism | Required Content |
|---|---|---|
| **System scope, assumptions, blocking questions** | `system_definition` (`assumptions[]`, `openQuestions[]`, `constraints[]`) via `create_proposal` / `mutate_project` | Clear statement, impact, `blocking: true` if it blocks FSD freeze. |
| **Design rationale & trade-offs** | `create_proposal.description` + `add_comment` on affected entity | Reason for choice, constraints weighed, alternatives rejected, evidence URLs/docs, residual impact/uncertainties. |
| **Requirement quality / semantic notes** | `record_semantic_review` (`draft_observation` / `needs_human_revision`) | ISO/IEC/IEEE 29148 attribute findings and concrete wording fix. |
| **Datasheet / supplier provenance** | `submit_technical_evidence` (`component`, `pin_profile`, `power`) or `provenance` field | Verifiable `sourceKind` (`manufacturer_datasheet`, etc.) and reference; never overwrite `human_verified`. |
| **Follow-up work for humans or later sessions** | `manage_task({ action: "suggest", ... })` or `sync_missing_data_tasks` (from `FRESH` full-coverage snapshot) | Bounded title, clear acceptance expectation, linked `entityIds[]`; never self-assign. |
