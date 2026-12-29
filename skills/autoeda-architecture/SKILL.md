---
name: autoeda-architecture
description: >-
  Design, inspect, and validate electronics system architecture, functional blocks,
  ports, buses/ICD, voltage-domain level shifting, and ERC checks (ARC-001..ARC-026)
  in AutoEDA via MCP.
license: MIT
compatibility: AutoEDA MCP >= 4.0.0 (Streamable HTTP + OAuth 2.1).
metadata:
  author: AutoEDA
  version: "3.1.0"
---

# AutoEDA Architecture & ICD

Design and audit electronic block diagrams, electrical interfaces (ICD), and deterministic ERC rules (`ARC-001..ARC-026`) using `toolset=architecture` and the shared rules in `autoeda-mcp`.

## 1. Context Loading

1. Read `get_architecture_overview({ projectId })` (`detail: "summary"` omits ports/layout by default; request `includePorts: true` or `detail: "full"` only when needed). If `MISSING` or `STALE`, call `compute_context({ projectId, module: "architecture" })`.
2. Inspect linked requirements (`get_entities({ projectId, type: "requirement" })`), power rails (`get_power_budget`), and traceability (`list_relations`) before proposing blocks or interfaces.

## 2. Core Workflow

1. **Block Partitioning:** Model physical/functional hardware subsystems (MCU/FPGA, PMIC/Regulators, AFE/Sensors, Transceivers, Isolation Barriers, Connectors) as `type: "architecture"` entities with `data.kind: "block"`. Never impose software layers (`L0/L1/L2`) onto physical hardware blocks.
2. **Ports & Voltage Domains:** Define explicit ports on each block with direction, protocol/signal class, nominal voltage, guaranteed limits and a documented return reference. Verify both transmitter and receiver evidence in the relevant operating conditions.
3. **Connections & ICD:** Model point-to-point links (`data.kind: "connection"`) and shared multipoint buses (`data.kind: "bus"`) as `type: "architecture"` entities, checking adverse leakage for both high and low I²C states, isolation crossings and `railId` feeds (see [Buses and ICD](references/buses-and-icd.md)).
4. **Interface Contract v2:** For I2C/SMBus, SPI/QSPI/OSPI, UART, I2S/TDM, CAN/CAN-FD (including common-mode window `busBiasMin/Max`, `groundPotentialDifferenceMin/Max`, `commonModeNoise`, `commonModeMin/Max` checked by `IC-CAN-PHYSICAL`), and RS-485/422, populate `interfaceContract` with `contractVersion: 2`, typed profile, endpoint/segment IDs, and evidence refs. Inspect `interfaceContracts` in `get_architecture_overview` for findings, missing fields, CAD constraints, and baseline hash.
5. **Batch Persistence & Traceability:** Group related blocks, connections, and relations (`REQ-*`, `PWR-*`) in one `create_proposal` (`propose`) or `mutate_project` (`edit`) batch using `tempId` / `$<tempId>`.
6. **Verify ERC & Cross-Module:** After writes, materialize updated checks with `compute_context({ projectId, module: "architecture" })` (`ARC-001..ARC-026`) and `validate_project({ projectId, module: "architecture" })` or global `cross_module` (`XMOD-001..XMOD-017`, `XMOD-PIN-BOM`). Review `XMOD-017` at project level and inspect the specific requirement IDs it identifies. An allocation alone does not establish which input limit was violated.

## 3. Domain Rules & Governance

- Apply domain-specific isolation, ESD, and bus rules from `autoeda-requirements/references/domains/` (`industrial-24v-plc.md`, `automotive-12v-24v.md`, `medical-safety-isolated.md`).
- When previewing documentation with `render_document({ kind: "design_package", sections: [...] })`, note that metadata-only `overview` has `not_evaluated` global validation and cannot replace `validate_project`.
