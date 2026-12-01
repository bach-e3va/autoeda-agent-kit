---
name: autoeda-architecture
description: >-
  Design, inspect, and validate electronics system architecture, functional blocks,
  ports, buses/ICD, voltage-domain level shifting, and ERC checks (ARC-001..ARC-013)
  in AutoEDA via MCP.
license: UNLICENSED
compatibility: Compatible with any MCP client supporting Streamable HTTP + OAuth 2.1.
metadata:
  author: autoeda
  version: "1.0.0"
---

# AutoEDA Architecture & ICD

Design and audit electronic block diagrams, electrical interfaces (ICD), and deterministic ERC rules (`ARC-001..ARC-013`) using AutoEDA MCP as the single source of truth.

## 1. Mandatory Startup Sequence

1. Call `list_projects` and `agent_permissions` to verify project scope and effective access (`propose` vs `edit`).
2. Load current architecture state with `get_architecture_overview`.
3. Inspect linked requirements (`list_entities` with `type: "requirement"`), power rails (`get_power_budget`), and traceability (`list_relations`) before proposing new blocks or connections.

## 2. Core Workflow

1. **Block Partitioning:** Model physical/functional hardware subsystems (MCU/FPGA, PMIC/Regulators, AFE/Sensors, Transceivers, Isolation Barriers, Connectors) as `architecture_block` entities. Never impose software layers (`L0/L1/L2`) onto physical hardware blocks.
2. **Ports & Voltage Domains:** Define explicit ports on each block with direction, protocol/signal class, and nominal operating voltage (`voltageV` / I/O domain) so `ARC-*` checks catch mismatches.
3. **Connections & ICD:** Model point-to-point links, shared buses, differential pairs, isolation crossings, and power feeds as `architecture_connection` entities (see [Buses and ICD](references/buses-and-icd.md)).
4. **Traceability:** Link every critical block or interface to its governing `REQ-*` and `PWR-*` rail via `create_relation` (when authorized) or include relations inside `create_proposal`.
5. **Re-check ERC:** Call `get_architecture_overview` after changes or proposals to inspect updated `ARC-001..ARC-013` findings.

## 3. Domain Context & Governance

- Apply domain-specific isolation, ESD, and bus rules from `autoeda-requirements/references/domains/` when relevant (for example `industrial-24v-plc.md`, `automotive-12v-24v.md`, `medical-safety-isolated.md`).
- Default to `create_proposal` and `add_comment` unless the user explicitly requested direct `edit` writes and `agent_permissions` grants them.
- Never self-assign tasks; use `suggest_task` for new integration or review follow-ups.
