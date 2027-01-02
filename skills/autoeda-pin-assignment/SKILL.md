---
name: autoeda-pin-assignment
description: >-
  Investigate IC pin capabilities from official manufacturer datasheets, define
  physical component instances and signals, generate and validate pin matrices
  (PIN-001..PIN-026, pin-rules-2.5.0), and review KiCad/EasyEDA CAD sync with or without a common base via AutoEDA MCP.
license: MIT
compatibility: AutoEDA MCP >= 4.0.0 (Streamable HTTP + OAuth 2.1).
metadata:
  author: AutoEDA
  version: "3.2.0"
---

# AutoEDA Pin Assignment & Validation

Design, verify, and synchronize IC pin assignments (`PIN-001..PIN-026`, `pin-rules-2.5.0`) using `toolset=pinout` and the shared rules in `autoeda-mcp`.

## 1. Context Loading

1. Read `get_pinout_context({ projectId, includeRevisions: true })` (if `MISSING`/`STALE`, call `compute_context({ projectId, module: "pinout" })`).
2. Inspect linked requirements (`get_entities({ projectId, type: "requirement" })`), `get_architecture_overview`, `get_power_budget`, and `list_relations` before proposing assignments.

## 2. Core Workflow

1. **Signals & Physical Instances:** Derive logical signals (`kind: "signal"`) with `electricalClass` (`digital`, `open_drain`, `clock`, `analog`, `differential`, `reset`, `power`) from architecture interfaces, and distinguish catalog `component`s from physical `component_instance`s (`U1`, `U2`).
2. **Evidence & Vendor Profiles:** Check `list_pin_profile_library`. To parse STM32CubeMX XML or Zephyr `*-pinctrl.dtsi` without DB writes, call `parse_vendor_pin_profile`; to create a human proposal, call `import_vendor_pin_profile`. Record provenance (`"extracted_unverified"` or `"cross_checked"`, never `"human_verified"` or `confirmed: true` on `assumption`). Model `gpioMatrixProtocols` and `matrixCapable: true` only when datasheet-verified, `restrictions[]` (`hard_forbid` | `require_waiver` | `advisory`), and binding system rules (`PIN-015`) in `system_definition.constraints[]` (see [Pin Validation & Provenance Guide](references/pin-validation-and-provenance.md)).
3. **Solver & Replacement Impact (`compute_pinout`, `analyze_impact`):**
   - Run `compute_pinout({ operation: "propose", projectId, instanceId })` to generate candidates respecting `hard_forbid`, VDDIO bank compatibility (`PIN-007`), and internal `resourceKey` exclusivity. Optional controls: `recalculateUnconfirmed: true` (re-solves unconfirmed `proposed` signal pins while preserving `confirmed`/power/reserved pins), `lockedAssignments: [{ signalId, pinNumber, selectedFunction? }]` (pins specific signals before solving; `hard_forbid` locks are rejected deterministically), and soft `preferences` (`avoidWarningPins`, `groupByInterface`, `preferredPins`, `avoidPins`). Inspect `solverStatus` (`SOLVED`, `PROVEN_UNSAT`, `SEARCH_BUDGET_EXCEEDED` — server budget `1500`, `autoeda-bridge mcp-local` up to `5000`, never treat budget exhaustion as infeasibility — or `INSUFFICIENT_DATA`) and `diagnostics` (`summary`, `causes`, `bottlenecks`, `unmetPreferences`). Without `materializeProposal`, the solver never writes or confirms assignments.
   - To create a human-reviewable matrix proposal directly from a `SOLVED` run without manually re-serializing `pin_matrix.assignments[]`, pass `materializeProposal: { enabled: true, title?, rationale?, idempotencyKey?, baseVersion? }` (requires `propose` permission). It persists a `pending` proposal (never auto-approved or `human_verified`) and returns both `materializedProposal` and `proposedEvaluation` (`PIN-001..PIN-026`).
   - When swapping an IC, run `analyze_impact({ kind: "replacement", projectId, groupId | currentComponentId, candidateComponentId })` first (`bomDeltaUsd`, pin compatibility). Keep active components `seleccionado` (unless `dnp: true`) for `XMOD-PIN-BOM`.
4. **Propose/Edit Matrix:** Prefer `compute_pinout({ operation: "propose", ..., materializeProposal: { enabled: true } })` for solver-generated matrices. For manual edits or overrides, use `create_proposal` (`propose`) or `mutate_project` (`edit`, with `tempId`/`$tempId` and `idempotencyKey`). In `pin_matrix.assignments[]`, use exact enums: `usage` (`signal|power|ground|reserved|unused`), `origin` (`agent_proposed|manual|cad_imported`), `confirmationStatus` (`proposed|confirmed`), `resourceKey`, `selectedFunction`, and `manualOverride: true` + `justification` (>= 10 chars) for `require_waiver` (`hard_forbid` cannot be overridden).
5. **Evaluate Matrix (`compute_pinout`):** Run `compute_pinout({ operation: "evaluate", projectId, instanceId })` to inspect `PIN-001..PIN-026` (`validated`, `conditional`, `data_required`, `blocked`, `unverified`). Use `compute_pinout({ operation: "compare_revisions", projectId, instanceId, fromRevisionId, toRevisionId })` to diff human revisions.
6. **CAD Pinout Export & Sync Separation:**
   - Export read-only via `export_cad({ scope: "pinout", projectId, instanceId, cadTool, outputMode })` (never writes sync state).
   - Record an explicit sync checkpoint via `record_cad_sync({ scope: "pinout", projectId, instanceId, cadTool })` (`propose`).
   - Read sync state via `get_sync_status({ projectId, instanceId })`.
   - Preview netlist diffs without writes via `preview_cad_diff({ scope: "pinout", ... })`, or import with proposal & `CAD-PASSIVE-001..004` audit via `import_cad_diff({ scope: "pinout", ... })` (these two tools live in `toolset=cad` or `full`, not `toolset=pinout`).
   - With `scope: "pinout"`, require an independent `diff.baseRevisionId` before describing a comparison as `3-way`. In `2-way_fallback` the base is null. Quote `diff.warning` and request human review of concurrent local edits.

For sequential SAR channels verify settling and reserve conversion and switching time inside each sample slot. Check the actual ADC mode and any parallelism against primary evidence.

### Bus timing evidence

For each timing limit, check the applicable specification revision, mode, signal, edge, thresholds, units and min/max column. Cite the exact table or row when reporting a numeric limit. If the source is unavailable, leave that limit unverified and identify the reference or measurement needed. Never transfer a voltage factor or footnote from one edge to the other.

For I²C check SDA and SCL separately. In NXP UM10204 Rev. 7, p. 44, Fast-mode rise time is 20–300 ns. The minimum of 20 ns × VDD / (5.5 V) applies to **fall** time. For a passive pull-up and lumped capacitance, the 30–70% rise time is approximately 0.8473 × R × C (Ω × F gives seconds). Use effective resistance including parallel pull-ups and tolerance, with the relevant capacitance extremes for both limits. This model does not predict the driven falling edge. Unknown loading leaves timing open until bounded or measured. Check sink current and logic levels independently.

## 3. Hard Boundaries

- Never claim `validated` without executing `compute_pinout({ operation: "evaluate", ... })` against verifiable documentation (`manufacturer_datasheet`, `vendor_xml`, or `standard`).
- Never mark `vendor_xml`/`footprint_ipc` mappings `verified: true` without datasheet verification, and never approve pin revisions or proposals.
- Check both `reviewState` (`missing`, `stale`, `provisional`, `validated`) and electrical status before release; provisional reviews allow iteration only. Use `allowDraft: true` for working copies and `baselineOnly: true` for project CAD exports requiring all instance reviews.
