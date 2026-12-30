---
name: autoeda-components
description: >-
  Manage electronic parts selection, ActiveBOM/AML alternates (IPC-9592B /
  ECSS-Q-ST-30-11C / IEC 62402), lifecycle/NRND risk, electrical/thermal
  derating, and supplier tracking in AutoEDA via MCP.
license: MIT
compatibility: AutoEDA MCP >= 4.0.0 (Streamable HTTP + OAuth 2.1).
metadata:
  author: AutoEDA
  version: "3.1.0"
---

# AutoEDA Components & AML

Curate electronic parts, Approved Manufacturer Lists (AML), alternates, derating margins, and procurement risk using `toolset=components` and `autoeda-mcp`.

Check these instructions against the current toolset, project requirements and primary manufacturer evidence. Report discrepancies and preserve human approval gates.

## 1. Context Loading (Token & CPU Efficient)

1. Load only the context required for the current selection or audit:
   - Existing parts & groups: `get_entities({ projectId, type: "component" })` (keep default `compact: true`; fetch full data by `entityId` only for parts being edited).
   - BOM status/issues: `get_bom({ projectId, boards, mode, onlyIssues: true, includeFindings: true })` targeting the project's `MFG-REQ-*` lot & PCBA mode (avoid sweeping all `2/5/10/20/50` × `economic`/`standard` combinations unless explicitly asked).
   - Cross-module reads only when needed: `get_architecture_overview({ projectId, includeIcd: false, includeFindings: false })` for `blockId` linking; `get_power_budget({ projectId })` for rail envelopes; `get_supplier_snapshot` filtered by `entityId` or `lcscCode` (avoid unfiltered project-wide dumps).
   - Materialization note: `compute_context` accepts `module: "bom"` (not `"components"`). Never pass `force: true` on `FRESH` snapshots; run `validate_project({ projectId, module: "components" })` for `COMP-*` rules.

## 2. Core Workflow

1. **Bounded Commercial Research (`refresh_supplier_parts` + `get_supplier_snapshot`):**
   - Define hard/soft electrical and `MFG-REQ-*` batch constraints before querying suppliers.
   - Inspect filtered `get_supplier_snapshot` for historical context. An embedded record, missing expiry or `expired: false` alone cannot prove current availability. Match the C-code, MPN, manufacturer and package and check the individual result's channel, `queryId`, timestamps and `jlcpcbVerified` for JLCPCB.
   - Execute explicit external lookups/searches via `refresh_supplier_parts` (1–5 bounded requests per call; keep `compact: true`, `bypassCache: false` unless stale/expired, and `limit: 5` on `search`). Declare `accessStatus` (`LIVE` | `PARTIAL` | `NONE`), `mechanism`, `checkedAt`, and `observationKey`. Treat `null` stock as `LISTED_STOCK_UNKNOWN` (never `0`) and stop at `TECHNICAL_PRESELECTION` unless `accessStatus === "LIVE"`. Respect `channel: "jlcpcb"` when JLCPCB SMT verification is required, prioritizing the project's `MFG-REQ-*` lot size. Follow [Component Research Protocol v2.4](references/component-research-v2.4.md).
2. **Typed Ratings, Standard Derating & Package Alignment (`COMP-REQ-001..003`, `COMP-RATINGS`, `COMP-PROVENANCE`, `COMP-PKG-MISMATCH`):**
   - Separate Recommended Operating Conditions (`ratings`: `voltageMinV`, `voltageMaxV`, `voltageNomV`, `currentMaxA`, `powerMaxW`, `tempMinC`, `tempMaxC`) from Absolute Maximum Ratings, apply standard derating margins (IPC-9592B / ECSS-Q-ST-30-11C baseline unless project requirements are stricter), and attach `provenance` (`sourceKind`, `referenceUrl`, `documentTitle`). Verify `component.package` vs `supplier.package` and passive codes (see [Selection & AML Guide](references/selection-and-aml.md)).
3. **Group Modeling (`kind: "group"`), AML (IEC 62402) & Replacement Impact:**
   - Model every selectable IC (`isIC: true`, `status: "seleccionado"`) and critical single-source component as primary (`componentId`) of a `kind: "group"` entity (with `alternativeIds[]` and `blockId`) so it is Pinout-eligible and trackable by replacement analysis.
   - Evaluate swapping impact with `analyze_impact({ kind: "replacement", projectId, groupId | currentComponentId, candidateComponentId })` (`bomDeltaUsd`, pin compatibility; self-replacement has zero delta).
4. **Lifecycle, BOM & Component Validation:**
   - Keep `lifecycleStatus` (`active`, `nrnd`, `eol`, `obsolete`, `unknown`) current; discarded/EOL/obsolete parts are excluded from research and pinout export.
   - After writes, run `validate_project({ projectId, module: "components" })` for `COMP-001..COMP-007`, `COMP-RATINGS`, `COMP-PROVENANCE`, `COMP-PKG-MISMATCH`, `COMP-REQ-001..003`, and `compute_context({ projectId, module: "bom", boards, mode })` (single target lot/mode) for `BOM-001..BOM-005`, `BOM-LIBTYPE-UNKNOWN`, `BOM-MODE-COMPAT`, and `totalPurchaseQty`.
5. **Coherent Batched Persistence:**
   - Submit technical evidence via `submit_technical_evidence` (`targetKind: "component"`, safe `patch.provenance.*` fields; defaults to proposal unless `applyDirectly: true` with `edit`; server owns `verificationState`).
   - Propose new components, `group` entities, alternates, support passives, and `REQ-*`/`blockId` relations in one `create_proposal` (`propose`) or `mutate_project` (`edit`, up to 10 ops with `expectedVersion` and `idempotencyKey`). Never invent commercial stock/pricing/MOQ or auto-create components from searches.

A comparative score alone cannot establish electrical compatibility. Inspect missing and conditional checks for each variant and verify the operating envelope at every applicable rail and mode. Keep final selection subject to human review.
