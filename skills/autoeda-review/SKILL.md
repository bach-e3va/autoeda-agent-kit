---
name: autoeda-review
description: >-
  Conduct independent engineering gate reviews across AutoEDA modules: combine
  deterministic checks (REQ-Q*, ARC-*, PWR-*) with cross-module semantic audits,
  classified findings, comments, and task suggestions without self-approving.
license: MIT
compatibility: Compatible with any MCP client supporting Streamable HTTP + OAuth 2.1.
metadata:
  author: AutoEDA
  version: "1.4.0"
---

# AutoEDA Independent Review & Gates

Perform structured, independent design reviews and pre-baseline gate checks in AutoEDA—distinguishing deterministic backend rule checks from semantic engineering judgment.

## 1. Mandatory Startup Sequence

1. Call `list_projects` and `agent_permissions` first.
2. Run all deterministic read checks before forming conclusions:
   - `validate_project` (unified cross-module audit covering `REQ-Q001..REQ-Q019`, `ARC-001..ARC-016`, `COMP-001..COMP-007` + `COMP-PKG-MISMATCH`/`COMP-RATINGS`/`COMP-PROVENANCE`, `BOM-001..BOM-005` + `BOM-LIBTYPE-UNKNOWN`/`BOM-MODE-COMPAT`, `PWR-001..PWR-023`, `PIN-001..PIN-026` / `pin-rules-2.3.0`, `CAD-001..CAD-015`, `FW-001..FW-016`, `RSK-001..RSK-004`, `XMOD-001..XMOD-016` + `XMOD-PIN-BOM`, `suspectRelations`, `stalePinsSummary`, `missingDataRequests`, and `notEvaluableChecks`; defaults to bounded `detail: "summary"` and paginates via `module`, `severity`, `limit: 50`, and `offset` — paginate with `offset` when `hasMore` is true instead of calling `detail: "full"` unnecessarily)
   - `get_fsd_context` and `check_fsd_readiness`
   - `get_architecture_overview`
   - `get_power_budget` and `get_bom`
   - `get_pinout_context` / `evaluate_pin_matrix`
   - `get_cad_context` and `get_firmware_context`
   - `render_design_package` (preview consolidated Design Package across all active modules)
   - `list_entities` (`component`, `risk`), `list_relations` (check `suspect: true` or `onlySuspect: true`), and `list_proposals`
3. Inspect existing discussions via `list_comments` and open work items via `list_tasks`.

## 2. Two-Layer Gate Model

1. **Layer A — Deterministic Backend Checks (Facts):**
   - `XMOD-001..XMOD-016`, `XMOD-PIN-BOM`, `RSK-001..RSK-004`, suspect relations, missing data requests & stale pins via `validate_project` (inspect `coreHardwareCoverageRatio` alongside `moduleCoverageRatio`)
   - `REQ-Q001..REQ-Q019` via `check_fsd_readiness`
   - `ARC-001..ARC-016` via `get_architecture_overview`
   - `PWR-001..PWR-023` via `get_power_budget` and `BOM-001..BOM-005` + `BOM-LIBTYPE-UNKNOWN` + `BOM-MODE-COMPAT` via `get_bom`
   - `PIN-001..PIN-026` (`pin-rules-2.3.0`) via `evaluate_pin_matrix` and `CAD-PASSIVE-001..004` via `import_cad_pinout_diff`
   - `CAD-001..CAD-015` via `get_cad_context` and `FW-001..FW-016` via `get_firmware_context`
   - `COMP-001..COMP-007`, `COMP-PKG-MISMATCH`, `COMP-RATINGS`, and `COMP-PROVENANCE` via `validate_project` (`module: "components"`) and `get_bom`
2. **Layer B — Independent Semantic Engineering Audit (Judgment):**
   Verify cross-module consistency that deterministic checks cannot infer alone (see [Gate Checks & Severity Criteria](references/gate-checks.md)):
   - Do power rails and worst-case autonomy satisfy `REQ-*` battery/thermal/environment limits?
   - Do architecture interfaces, voltage domains, isolation barriers, and protections match applicable domain pack risks?
   - Do components in `list_entities` (`component`) have adequate `ratings`, `lifecycleStatus` (`active`, avoiding `nrnd`/`eol`/`obsolete`), footprint/package compatibility, and `provenance`?
   - Are `state === "Aprobado"` items truly backed by `verification` plans and non-ambiguous metrics (and never confused with `implementationStatus === "implemented"` or `verification.status === "passed"`)?

## 3. Reporting Findings & Governance

- Classify every finding cleanly as **Blocker**, **Warning**, or **Observation** with exact entity codes (`REQ-xxx`, `BLK-xxx`, `PWR-xxx`), observed vs expected evidence, and recommended remediation.
- Publish actionable findings via `add_comment`, structured change candidates via `create_proposal`, or follow-up work via `suggest_task`.
- **Hard Boundary:** NEVER approve proposals, NEVER approve FSD baselines, NEVER flip `verification.result` to `"pass"` without explicit human test evidence, and NEVER self-assign tasks.

## MCP 2 response and engineering contract

Read current engine ranges from get_server_info (PIN-001..026, with ADC PIN-022..024, differential PIN-025 and stale PIN-026). `validate_project` summary includes exact counters but omits MDR/suspect/stale arrays unless explicitly requested; paginate each diagnostic independently. Scope findings by actual references and pin identities. A metadata-only overview is not_evaluated globally. Treat solver budget_exhausted and pending evidence revalidation as incomplete evidence, never as infeasibility or permission to approve. Structured document projections preserve source snapshots and expose sampled XMOD totals.
