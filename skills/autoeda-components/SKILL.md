---
name: autoeda-components
description: >-
  Manage electronic parts selection, ActiveBOM/AML alternates, lifecycle/NRND risk,
  electrical/thermal derating, and supplier tracking in AutoEDA via MCP.
license: UNLICENSED
compatibility: Compatible with any MCP client supporting Streamable HTTP + OAuth 2.1.
metadata:
  author: autoeda
  version: "1.1.0"
---

# AutoEDA Components & AML

Curate critical electronic parts, Approved Manufacturer Lists (AML), alternates, derating margins, and procurement risk in AutoEDA.

## 1. Mandatory Startup Sequence

1. Call `list_projects` and `agent_permissions` to confirm scope and permissions (`propose` vs `edit`).
2. Inspect existing parts and BOM groups via `list_entities` (`type: "component"`) and `get_entity` on critical ICs/discretes.
3. Review governing constraints via `get_architecture_overview`, `get_power_budget`, `get_bom`, and `list_relations` so part ratings satisfy circuit requirements and ActiveBOM completeness.

## 2. Core Workflow

1. **Requirement-to-Part Alignment & Typed Ratings:** Verify `ratings` (`voltageMinV`, `voltageMaxV`, `voltageNomV`, `currentMaxA`, `powerMaxW`, `tempMinC`, `tempMaxC`), ESR/SRF, tolerance, isolation rating, `variant`, and `provenance` (`sourceKind`, `verificationState`, `referenceUrl`, `documentTitle`) against linked `REQ-*`, `ARC-*`, and `PWR-*` nodes (see [Selection & AML Guide](references/selection-and-aml.md)).
2. **AML & Second Sourcing:** Identify single-source critical ICs, connectors, and magnetics; document pin-compatible or footprint-equivalent alternates where available.
3. **Lifecycle & Supply Risk:** Persist `lifecycleStatus` (`active`, `nrnd`, `eol`, `obsolete`, `unknown`) cleanly, inspect `get_bom` (`BOM-001..BOM-005` and `componentsComplete`), and flag NRND, EOL/Obsolete, zero-stock, or long-lead parts via `add_comment` or `suggest_task`.
4. **Structured Updates:** Propose new components, alternates, or spec corrections using `create_proposal` (or `batch_update_components` — which supports `variant`, `lifecycleStatus`, `ratings`, and `provenance` — or `patch_entity` only when authorized for direct `edit` and requested by the user). Note: `human_verified` provenance is reserved exclusively for human users.
5. **Traceability:** Connect key parts (`component`) to their parent architecture blocks and requirements using `create_relation` (or inside a proposal).

## 3. Rules & Boundaries

- Never invent MPNs, distributor stock, pricing, or AEC-Q/medical certifications—only state verified datasheet/supplier values or mark assumptions explicitly.
- Never self-approve proposals or auto-assign procurement tasks (`suggest_task` only).
