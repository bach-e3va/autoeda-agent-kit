---
name: autoeda-components
description: >-
  Manage electronic parts selection, ActiveBOM/AML alternates, lifecycle/NRND risk,
  electrical/thermal derating, and supplier tracking in AutoEDA via MCP.
license: MIT
compatibility: AutoEDA MCP >= 3.0.0 (Streamable HTTP + OAuth 2.1).
metadata:
  author: AutoEDA
  version: "3.1.0"
---

# AutoEDA Components & AML

Curate electronic parts, Approved Manufacturer Lists (AML), alternates, derating margins, and procurement risk using `toolset=components` and `autoeda-mcp`.

Check these instructions against the current toolset, project requirements and primary manufacturer evidence. Report discrepancies and preserve human approval gates.

## 1. Context Loading

1. Inspect components (`get_entities({ projectId, type: "component" })`), `get_bom`, `get_architecture_overview`, `get_power_budget`, and persisted commercial data (`get_supplier_snapshot({ projectId })`). Materialize `MISSING`/`STALE` contexts with `compute_context`.

## 2. Core Workflow

1. **Bounded Commercial Research (`refresh_supplier_parts` + `get_supplier_snapshot`):**
   - Define hard/soft electrical and `MFG-REQ-*` batch constraints before querying suppliers.
   - Inspect `get_supplier_snapshot` for historical context. An embedded record, missing expiry or `expired: false` alone cannot prove current availability. Match the C-code, MPN, manufacturer and package and check the individual result's channel, `queryId`, timestamps and `jlcpcbVerified` for JLCPCB.
   - Execute explicit external lookups/searches via `refresh_supplier_parts` (1–5 bounded requests per call; supports `search` and LCSC `lookup`). Declare `accessStatus` (`LIVE` | `PARTIAL` | `NONE`), `mechanism`, `checkedAt`, and `observationKey`. Treat `null` stock as `LISTED_STOCK_UNKNOWN` (never `0`) and stop at `TECHNICAL_PRESELECTION` unless `accessStatus === "LIVE"`. Respect `channel: "jlcpcb"` when JLCPCB SMT verification is required, prioritizing `MFG-REQ-*` lot sizes before `2/5/10/20/50`. Follow [Component Research Protocol v2.4](references/component-research-v2.4.md).
2. **Typed Ratings & Package Alignment (`COMP-REQ-001`, `COMP-REQ-002`, `COMP-REQ-003`, `COMP-RATINGS`, `COMP-PROVENANCE`, `COMP-PKG-MISMATCH`):**
   - Separate Recommended Operating Conditions (`ratings`: `voltageMinV`, `voltageMaxV`, `voltageNomV`, `currentMaxA`, `powerMaxW`, `tempMinC`, `tempMaxC`) from Absolute Maximum Ratings, apply derating, and attach `provenance` (`sourceKind`, `referenceUrl`, `documentTitle`). Verify `component.package` vs `supplier.package` and passive codes (see [Selection & AML Guide](references/selection-and-aml.md)).
3. **AML & Replacement Impact:** Document pin/footprint alternates and evaluate swapping impact with `analyze_impact({ kind: "replacement", projectId, groupId | currentComponentId, candidateComponentId })` (`bomDeltaUsd`, self-replacement has zero delta).
4. **Lifecycle & BOM Rules:** Keep `lifecycleStatus` (`active`, `nrnd`, `eol`, `obsolete`, `unknown`) current; discarded/EOL/obsolete parts are excluded from research and pinout export. Recompute `compute_context({ projectId, module: "bom", boards, mode })` to verify `BOM-001..BOM-005`, `BOM-LIBTYPE-UNKNOWN`, `BOM-MODE-COMPAT`, and `totalPurchaseQty` (MOQ + Economic `Extended` feeder fees vs hard Standard-only blocks).
5. **Coherent Batched Persistence:** Submit technical evidence via `submit_technical_evidence` (`targetKind: "component"`, safe `patch.provenance.*` fields; defaults to proposal unless `applyDirectly: true` with `edit`; server owns `verificationState`). Propose new components/alternates/peripherals and relations via `create_proposal` (`propose`) or batch edits via `mutate_project` (`edit`, up to 10 ops with `expectedVersion` and `idempotencyKey`). Never invent commercial stock/pricing/MOQ or auto-create components from searches.

A comparative score alone cannot establish electrical compatibility. Inspect missing and conditional checks for each variant and verify the operating envelope at every applicable rail and mode. Keep final selection subject to human review.
