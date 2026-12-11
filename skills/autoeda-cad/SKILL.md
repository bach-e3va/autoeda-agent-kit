---
name: autoeda-cad
description: >-
  Organize schematic sheets, symbols, nets, and PCB specs; run deterministic CAD
  validation (CAD-001..CAD-015); export/import UID-tracked 3-way diffs for KiCad and EasyEDA;
  inspect pending sync diff queues and import external ERC/DRC reports into AutoEDA via MCP.
license: MIT
compatibility: AutoEDA MCP >= 2.0.0 (Streamable HTTP + OAuth 2.1).
metadata:
  author: AutoEDA
  version: "1.4.0"
---

# AutoEDA CAD Integration & Governance

Organize schematic and PCB metadata, maintain 3-way synchronization with KiCad 9 and EasyEDA Pro, and execute deterministic cross-checks (`CAD-001..CAD-015`, `XMOD-009..XMOD-016`) against Components, Pinout, Architecture, and Power.

## 1. Mandatory Startup Sequence

1. Run `list_projects` and `agent_permissions` to verify project authorization (`read`, `propose`, or `edit`).
2. Load CAD state with `get_cad_context` (`detail: "summary"` by default, or `"full"` when inspecting entities, ERC/DRC findings, and sync logs).
3. Cross-check against upstream sources of truth (`get_pinout_context`, `get_architecture_overview`, `get_power_budget`, `list_entities` for `component`).

## 2. Core Workflow

1. **Maintain Structural CAD Entities:** Propose `cad` entities (`cad_schematic_sheet`, `cad_symbol_instance`, `cad_net`, `cad_pcb_spec`) through `create_proposal` (`propose`) or `patch_entity` (`edit`). Always map symbols to `componentId`/`instanceId` and nets to `signalId`/`interfaceId`/`railId`. For `cad_pcb_spec`, provide `boardWidthMm` and `boardHeightMm` when known.
2. **Export Canonical CAD Artifacts:** Run `export_project_cad` (`cadTool: "kicad" | "easyeda"`) to generate deterministic `.net` or `.enet.json` + EasyEDA Pro extension scripts with canonical hashes. `includeArtifacts` defaults to `true`; set it to `false` when only the structured `exchange` is needed. By default `recordSyncLog` is `false` (pure `read` inspection); pass `recordSyncLog: true` only when recording an official checkpoint (`propose`). See [CAD Integration & 3-Way UID Sync Reference](references/cad-sync-and-erc.md).
3. **Import & Diff 3-Way CAD Changes:** Pass modified netlists to `import_project_cad_diff` (`createProposal: true` by default for agents) so discrepant symbols, footprints, or nets are reconciled via `AutoEDA_InstanceId` / `AutoEDA_ComponentId` without overwriting AutoEDA decisions silently. Inspect queued diffs read-only using `list_sync_diffs` and `get_sync_diff_detail`.
4. **Import External ERC/DRC Reports:** Use `import_cad_validation_report` (`kicad_erc_json`, `kicad_drc_json`, `easyeda_erc_json`, `normalized_json`) so KiCad/EasyEDA errors are tracked auditable external evidence.
5. **Revalidation & Whole-Project Checks:** Trigger `request_cad_revalidation` when upstream hardware changes invalidate synced sheets/boards, and verify project consistency with `validate_project` (`module: "cad"` or full project).

## 3. Hard Boundaries

- AutoEDA is NOT a schematic/PCB editor and does NOT run native KiCad/EasyEDA physics ERC/DRC engines; never claim imported ERC/DRC reports were executed by AutoEDA.
- Never approve CAD proposals or waive (`resolutionStatus: "waived"`) external ERC/DRC findings (human-only governance).
- Never mutate Pinout pin assignments from CAD without creating a reviewed proposal via `import_cad_pinout_diff` / `create_proposal`.

## MCP 2 response and engineering contract

Requires AutoEDA MCP >= 2.0.0. Read the MCP 2 contract update in the reference linked above for compact defaults, evidence expansion, scoped hashes and human governance.
