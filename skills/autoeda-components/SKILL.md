---
name: autoeda-components
description: >-
  Manage electronic parts selection, ActiveBOM/AML alternates, lifecycle/NRND risk,
  electrical/thermal derating, and supplier tracking in AutoEDA via MCP.
license: MIT
compatibility: Compatible with any MCP client supporting Streamable HTTP + OAuth 2.1.
metadata:
  author: AutoEDA
  version: "1.5.0"
---

# AutoEDA Components & AML

Curate critical electronic parts, Approved Manufacturer Lists (AML), alternates, derating margins, and procurement risk in AutoEDA.

## 1. Mandatory Startup Sequence

1. Call `list_projects` and `agent_permissions` to confirm scope and permissions (`propose` vs `edit`).
2. Inspect existing parts and BOM groups via `list_entities` (`type: "component"`) and `get_entity` on critical ICs/discretes.
3. Review governing constraints via `get_architecture_overview`, `get_power_budget`, `get_bom`, and `list_relations` so part ratings satisfy circuit requirements and ActiveBOM completeness.

## 2. Core Workflow

1. **Live Commercial Research & Gate (`search_supplier_parts`, `get_supplier_part`):** Declare `access_status` (`LIVE` | `PARTIAL` | `NONE`), `mechanism`, `checked_at`, and `queryId` before citing real distributor stock, MOQ, `priceBreaks`, `libraryType` (`Basic` | `Preferred` | `Extended` | `Unknown`), `package`, or `datasheetUrl`. Treat `null` stock as `LISTED_STOCK_UNKNOWN` (never `0`) and stop at `TECHNICAL_PRESELECTION` (`NO HAY CANDIDATO ELEGIBLE CONFIRMADO`) unless `access_status === "LIVE"`. Respect authorized JLCPCB data (`channel: "jlcpcb"`) without substituting unverified mirrors, and prioritize project `MFG-REQ-*` batch sizes before `2/5/10/20/50`. Follow [Component Research Protocol v2.4](references/component-research-v2.4.md).
2. **Requirement-to-Part Alignment & Typed Ratings (`SEL-REQ-*`, `COMP-RATINGS`, `COMP-PROVENANCE`):** Verify Recommended Operating Conditions (`ratings`: `voltageMinV`, `voltageMaxV`, `voltageNomV`, `currentMaxA`, `powerMaxW`, `tempMinC`, `tempMaxC`), separate from Absolute Maximum Ratings (AMR), with derating and verifiable `provenance` (`sourceKind`, `verificationState`, `referenceUrl`, `documentTitle`). Check `COMP-PKG-MISMATCH` (`component.package` vs `supplier.package` and passive codes). See [Selection & AML Guide](references/selection-and-aml.md).
3. **AML & Second Sourcing:** Identify single-source critical ICs, connectors, and magnetics; document pin-compatible or footprint-equivalent alternates and check impact via `preview_component_replacement_impact` (`bomDeltaUsd`).
4. **Lifecycle & BOM Integrity:** Persist `lifecycleStatus` (`active`, `nrnd`, `eol`, `obsolete`, `unknown`) and inspect `get_bom` (`BOM-001..BOM-005`, `BOM-LIBTYPE-UNKNOWN`, `BOM-MODE-COMPAT`, `totalPurchaseQty` incl. MOQ and `economic` vs `standard` fees). In Economic, `Extended` parts remain eligible with the feeder surcharge; reserve `BOM-MODE-COMPAT` for hard restrictions such as restricted packages or explicitly Standard-only parts. A null `libraryType` emits `BOM-LIBTYPE-UNKNOWN` without a duplicate mode incompatibility. Flag risks via `add_comment` or `suggest_task`.
5. **Evidence & Structured Updates (`DERIVED_PROPOSAL` discipline):** Use `submit_technical_evidence` for technical evidence. Safe documentary fields may be supplied under `patch.provenance.*` (`sourceKind`, `manufacturer`, `mpn`, `package`, `documentTitle`, `revision`, `referenceUrl`, `page`, `sectionOrTable`, `quote`, `note`, and `limitBasis`); the server owns verification state and retrieval metadata. Propose new components, alternates, or implied peripheral parts (`create_proposal` with `dryRun: true` pre-check and `tempId`/`$<tempId>` ordering); never mutate downstream BOM items silently. Use `batch_update_components` (`dryRun: true` optional) or `patch_entity` only when authorized for direct `edit` and requested by the user. Human users exclusively set `human_verified`.
6. **Traceability:** Connect key parts (`component`) to parent `architecture` blocks, `power` rails, and governing `REQ-*` items using `create_relation` or inside a proposal.

## 3. Rules & Boundaries

- Never invent MPNs, distributor stock, MOQ, pricing, `libraryType`, or AEC-Q/medical certifications—use `search_supplier_parts`/`get_supplier_part` or explicitly classify unverified commercial parts as `TECHNICAL_PRESELECTION`.
- Never mark a package mismatch or `LISTED_STOCK_UNKNOWN` (`access_status !== "LIVE"`) part as commercially verified without observed supplier proof (`queryId`, `checkedAt`).
- Never self-approve proposals or auto-assign procurement tasks (`suggest_task` only).


## MCP 1.8 commercial identity

Use `newMpn` to update a component MPN in `batch_update_components`; `mpn` is a selector. Invalid ratings, negative commercial data and unknown library types are rejected. BOM uses explicit MOQ and normalized LCSC identity; conflicting commercial snapshots require reconciliation. No matches is a valid empty search; unavailable providers are reported separately.

## MCP 2 response and engineering contract

`get_bom` defaults to bounded summary rows and exact cost/finding counts; includeFindings and findingsLimit/offset request evidence separately. Supplier successes may be cached for 300 seconds, preserving checkedAt; bypassCache forces refresh and failures are not cached. Compact supplier rows inherit query metadata from the response header unless a source differs. Replacement preview defaults compact, compares regressions with the existing design, preserves instance context and exposes requested pin/finding detail only. Self-replacement is drop_in with zero new findings; existing errors remain visible. Discarded/EOL/obsolete parts are not eligible for new data research or pinout export.
