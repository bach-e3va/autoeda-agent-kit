---
name: autoeda-cad
description: >-
  Organize schematic sheets, symbols, nets, and PCB specs; run deterministic CAD
  validation (CAD-001..CAD-015); export/import UID-tracked diffs for KiCad and EasyEDA;
  inspect pending sync diff queues and import external ERC/DRC reports into AutoEDA via MCP.
license: MIT
compatibility: AutoEDA MCP >= 4.0.0 (Streamable HTTP + OAuth 2.1).
metadata:
  author: AutoEDA
  version: "3.1.0"
---

# AutoEDA CAD Integration & Governance

Organize schematic/PCB metadata, maintain KiCad 9 / EasyEDA Pro synchronization, and run deterministic checks (`CAD-001..CAD-015`, `XMOD-009..XMOD-011`, `XMOD-014..XMOD-016`) using `toolset=cad` and `autoeda-mcp`.

## 1. Context Loading

1. Read `get_cad_context({ projectId })` (if `MISSING`/`STALE`, call `compute_context({ projectId, module: "cad" })`).
2. Cross-check upstream hardware sources (`get_pinout_context`, `get_architecture_overview`, `get_bom`, `get_requirements_context({ projectId, sections: ["domain_requirements"], domain: "cad" })`).

## 2. Core Workflow

1. **Structural CAD Entities:** Propose `cad` entities (`cad_schematic_sheet`, `cad_symbol_instance`, `cad_net`, `cad_pcb_spec` with `boardWidthMm`/`boardHeightMm`) via `create_proposal` (`propose`) or `mutate_project` (`edit`), mapping symbols to `componentId`/`instanceId` and nets to `signalId`/`interfaceId`/`railId`.
2. **Export vs Sync Recording (Strict Separation):**
   - Generate canonical `.net` / `.enet.json` or exchange JSON without DB writes via `export_cad({ scope: "project" | "pinout", projectId, cadTool, outputMode })`.
   - For KiCad or EasyEDA Pro, use `scope: "project"` and `outputMode: "artifact"` or `"both"`. Inspect `artifact.pcbConstraintsFile` for `autoeda-pcb-constraints.json`. The default summary omits the artifact.
   - Explicitly record a sync checkpoint in BD only via `record_cad_sync({ scope: "project" | "pinout", projectId, cadTool })` (`propose`). See [CAD Integration & 3-Way UID Sync Reference](references/cad-sync-and-erc.md).
3. **Preview and import CAD changes.**
   - For Pinout, inspect `diff.comparisonMode` and `diff.baseRevisionId`. Surface `diff.warning` on `2-way_fallback` and defer reconciliation to a human.
   - Preview netlist comparison with zero writes via `preview_cad_diff({ scope: "project" | "pinout", projectId, cadTool, format, content })`.
   - Persist sync log, `sync_diff_set`, and human proposal via `import_cad_diff({ scope: "project" | "pinout", ... })` (reconciles via `AutoEDA_InstanceId` / `AutoEDA_ComponentId`).
   - Inspect diff queues read-only via `get_sync_status({ projectId, domain?, diffId?, instanceId? })`.
4. **External ERC/DRC Reports:** Import KiCad/EasyEDA reports via `import_cad_validation_report` (`kicad_erc_json`, `kicad_drc_json`, `easyeda_erc_json`, `normalized_json`).
5. **Revalidation & Checks:** Flag affected integrations/links via `notify_revalidation({ target: "cad_integration" | "requirement_artifact", ... })` (`propose`, never triggers implicit global validation), then verify with `validate_project({ projectId, module: "cad" })`.

## 3. Hard Boundaries

- AutoEDA is NOT a schematic/PCB editor and does NOT run native KiCad/EasyEDA physics ERC/DRC engines; never claim imported ERC/DRC reports were executed by AutoEDA.
- Never approve CAD proposals, diff sets, or waive (`resolutionStatus: "waived"`) ERC/DRC findings.
- Never overwrite Pinout assignments silently from CAD; always use `import_cad_diff` / `create_proposal`.
