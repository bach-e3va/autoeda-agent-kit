# CAD Integration, 3-Way UID Sync & External ERC/DRC Reference

> Use this reference alongside `get_cad_context`, `export_cad`, `record_cad_sync`, `preview_cad_diff`, `import_cad_diff`, and `import_cad_validation_report` to keep schematic/PCB artifacts synchronized with AutoEDA's Pinout, Components, Architecture, and Power sources of truth.

## 1. Persistent UID Tracking (`AutoEDA_*` Properties)

When exporting netlists (`export_cad` with `scope: "project"` or `"pinout"`), AutoEDA injects immutable identifiers to match entities after schematic re-annotation. A three-way comparison also needs an independent synchronized revision:

- `AutoEDA_InstanceId`: binds physical schematic symbols (`U1`, `R12`, `C4`) to `component_instance` entities.
- `AutoEDA_ComponentId`: binds symbol instances to catalog/ActiveBOM parts (`component`).
- `AutoEDA_Hash`: canonical pinout/netlist signature for idempotent import detection.

Never manually strip `AutoEDA_*` attributes in KiCad or EasyEDA Pro symbols; otherwise `import_cad_diff` falls back to reference-designator matching and queues structural conflicts.

## 2. Deterministic CAD Rules (`CAD-001..CAD-015`) & Cross-Checks (`XMOD-009..XMOD-016`)

| Rule Range | What AutoEDA Verifies Deterministically | Typical Remediation |
|---|---|---|
| `CAD-001..CAD-005` | Schematic sheet organization, symbol instance -> `componentId`/`instanceId` links, net -> `signalId`/`interfaceId`/`railId` links | Bind orphan `cad_symbol_instance` or `cad_net` entries to upstream entities |
| `CAD-006..CAD-010` | Package/footprint alignment against `component`, unmapped nets, power symbol mismatches, and stale pinout pointers | Sync `package` on `component`, run `compute_pinout` (`operation: "evaluate"`), re-export netlist |
| `CAD-011..CAD-015` | KiCad `.kicad_pro`/`.kicad_sch` structural contracts, board layer stack / impedance / differential specs, UID consistency, and pending `sync_diff_sets` alerts | Complete `cad_pcb_spec` constraints and resolve queued `sync_diff_sets` in UI |
| `CAD-PASSIVE-001..004` | Presence of external support passives in CAD netlist: I2C pull-ups, IC decoupling capacitors, crystal load capacitors, reset/strapping resistors | Add missing passives in schematic or verify ref prefix/net bindings |
| `XMOD-009..XMOD-016` | Cross-module parity between Pinout revisions, BOM selection (`XMOD-PIN-BOM`), CAD symbols/nets, and Firmware hardware bindings | Re-run `validate_project` after Pinout, Component, or CAD edits |

### PCB constraints in project exports

Keep `autoeda-pcb-constraints-v1` and its `canonicalHash` with the exported revision. Check `summary.appliedRules` and `summary.dataRequired`, then review `warnings`, `netClasses`, `differentialPairs`, `groundDomains`, `groundCrossings` and `protections`. Verify TVS or filter placement near the connector in CAD. An impedance target alone cannot determine pair width or gap.

IPC-2221 guidance depends on the declared copper, voltage and coating. Request missing evidence instead of inferring certification or substituting geometry. Review applicable IEC 62368-1 and IEC 60664-1 requirements separately, including altitude and pollution degree.

## 3. Agent Sync & Diff Queue Workflow

1. **Non-destructive CAD export (`export_cad` + `record_cad_sync`):**
   - `export_cad` (`COMPUTE`) never writes sync logs/state. Call `record_cad_sync` (`propose`) explicitly when recording an official export checkpoint.
2. **Preview & 3-way diff import (`preview_cad_diff` + `import_cad_diff`):**
   - Use `preview_cad_diff` (`COMPUTE`) to inspect diffs without creating proposals, sync logs, or diff sets.
   - Use `import_cad_diff` (`WRITE`) to persist sync logs and enqueue human-reviewable change sets in `sync_diff_sets` (and a proposal when `createProposal: true`). Read queued items with `get_sync_status`.
3. **External ERC/DRC evidence (`import_cad_validation_report`):**
   - Supports `kicad_erc_json`, `kicad_drc_json`, `easyeda_erc_json`, and `normalized_json`.
   - Imported violations remain tracked until a clean re-export resolves them or a human engineer records a documented waiver in AutoEDA UI. Agents must never waive ERC/DRC errors (`resolutionStatus: "waived"`).

## MCP v3 contract update

`get_cad_context` reads materialized snapshots (`compute_context` materializes `MISSING`/`STALE` views) and pages collections; findings and PCB assistance are opt-in. `export_cad` defaults to `outputMode: "summary"`: choose `artifact`, `exchange`, or `both` explicitly, and request `includeExtensionScript` only when needed. Exports preserve case-sensitive net identities and one canonical SHA-256 across representations. `includeUnassignedSignals` also affects actual netlist content. ERC/DRC imports require a recognized envelope: an empty violations array is valid and records a receipt, while malformed input is rejected. Imported findings start open; never force `syncStatus: "synced"` or waive errors. Diff replacement is scoped to project/tool/integration/known baseline. CAD and PCB assistance share topology-based passive checks: resistor names alone do not prove pull-ups, and modeled conditioning does not prove physical placement. CAD-001/011 exclude inactive/obsolete coverage obligations; a placed obsolete part still produces errors. Numeric PCB constraints are checked against declared fabrication data, without universal manufacturing guarantees. CAD-001..015, XMOD-009..016 and provenance identifiers remain traceable in compact output. Revalidation (`notify_revalidation`) updates only matching CAD requirement links and preserves conflicts.
