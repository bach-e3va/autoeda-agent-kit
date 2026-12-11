---
name: autoeda-architecture
description: >-
  Design, inspect, and validate electronics system architecture, functional blocks,
  ports, buses/ICD, voltage-domain level shifting, and ERC checks (ARC-001..ARC-016)
  in AutoEDA via MCP.
license: MIT
compatibility: Compatible with any MCP client supporting Streamable HTTP + OAuth 2.1.
metadata:
  author: AutoEDA
  version: "1.4.0"
---

# AutoEDA Architecture & ICD

Design and audit electronic block diagrams, electrical interfaces (ICD), and deterministic ERC rules (`ARC-001..ARC-016`) using AutoEDA MCP as the single source of truth.

## 1. Mandatory Startup Sequence

1. Call `list_projects` and `agent_permissions` to verify project scope and effective access (`propose` vs `edit`).
2. Load current architecture state with `get_architecture_overview` (defaults to `detail: "summary"` with `includeIcd: true` and `includeFindings: true`; request `detail: "full"` or `includeLayout: true` only when full maps/layout are needed).
3. Inspect linked requirements (`list_entities` with `type: "requirement"`), power rails (`get_power_budget`), and traceability (`list_relations`) before proposing new blocks or connections.

## 2. Core Workflow

1. **Block Partitioning:** Model physical/functional hardware subsystems (MCU/FPGA, PMIC/Regulators, AFE/Sensors, Transceivers, Isolation Barriers, Connectors) as `type: "architecture"` entities with `data.kind: "block"`. Never impose software layers (`L0/L1/L2`) onto physical hardware blocks.
2. **Ports & Voltage Domains:** Define explicit ports on each block with direction, protocol/signal class, and nominal operating voltage (`voltageV` / I/O domain) so `ARC-*` checks catch mismatches.
3. **Connections & ICD:** Model point-to-point links (`data.kind: "connection"`) and shared multipoint buses (`data.kind: "bus"`) with `type: "architecture"` entities, isolation crossings, and power feeds (`railId`) (see [Buses and ICD](references/buses-and-icd.md)).
4. **Traceability & Atomic Batching:** Link every critical block or interface to its governing `REQ-*` and `PWR-*` rail via `create_relation` (when authorized) or inside `create_proposal` using `tempId` (`$tempId`) to reference newly created entities in the same proposal.
5. **Re-check ERC & Cross-Module Readiness:** Call `get_architecture_overview` after changes or proposals to inspect updated `ARC-001..ARC-016` findings, `notEvaluableChecks`, and `coverage`, and call `validate_project` for cross-module checks (`XMOD-001..XMOD-016`, `XMOD-PIN-BOM`).

## 3. Domain Context & Governance

- Apply domain-specific isolation, ESD, and bus rules from `autoeda-requirements/references/domains/` when relevant (for example `industrial-24v-plc.md`, `automotive-12v-24v.md`, `medical-safety-isolated.md`).
- Default to `create_proposal` and `add_comment` unless the user explicitly requested direct `edit` writes and `agent_permissions` grants them.
- Never self-assign tasks; use `suggest_task` for new integration or review follow-ups.

## MCP 2 response and engineering contract

Architecture summary omits embedded ports by default; request includePorts:true to inspect them, and an explicit false is respected even in full mode. Compact relations keep IDs once at the root. CAD/pinout cascades select direct consumers and concrete pins without pulling findings from parent siblings. Use render_design_package with selected sections; a metadata-only overview has not_evaluated global validation and cannot serve as an engineering gate.
