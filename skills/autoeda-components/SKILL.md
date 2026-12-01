---
name: autoeda-components
description: >-
  Manage electronic parts selection, ActiveBOM/AML alternates, lifecycle/NRND risk,
  electrical/thermal derating, and supplier tracking in AutoEDA via MCP.
license: UNLICENSED
compatibility: Compatible with any MCP client supporting Streamable HTTP + OAuth 2.1.
metadata:
  author: autoeda
  version: "1.0.0"
---

# AutoEDA Components & AML

Curate critical electronic parts, Approved Manufacturer Lists (AML), alternates, derating margins, and procurement risk in AutoEDA.

## 1. Mandatory Startup Sequence

1. Call `list_projects` and `agent_permissions` to confirm scope and permissions (`propose` vs `edit`).
2. Inspect existing parts and BOM groups via `list_entities` (`type: "component"`) and `get_entity` on critical ICs/discretes.
3. Review governing constraints via `get_architecture_overview`, `get_power_budget`, and `list_relations` so part ratings satisfy circuit requirements.

## 2. Core Workflow

1. **Requirement-to-Part Alignment:** Verify voltage, current, power dissipation, ESR/SRF, tolerance, isolation rating, and temperature grade against linked `REQ-*`, `ARC-*`, and `PWR-*` nodes (see [Selection & AML Guide](references/selection-and-aml.md)).
2. **AML & Second Sourcing:** Identify single-source critical ICs, connectors, and magnetics; document pin-compatible or footprint-equivalent alternates where available.
3. **Lifecycle & Supply Risk:** Flag NRND, Obsolete, allocation-prone, or long-lead parts via `add_comment` or `suggest_task`.
4. **Structured Updates:** Propose new components, alternates, or spec corrections using `create_proposal` (or `batch_update_components` / `patch_entity` only when authorized for direct `edit` and requested by the user).
5. **Traceability:** Connect key parts (`component`) to their parent architecture blocks and requirements using `create_relation` (or inside a proposal).

## 3. Rules & Boundaries

- Never invent MPNs, distributor stock, pricing, or AEC-Q/medical certifications—only state verified datasheet/supplier values or mark assumptions explicitly.
- Never self-approve proposals or auto-assign procurement tasks (`suggest_task` only).
