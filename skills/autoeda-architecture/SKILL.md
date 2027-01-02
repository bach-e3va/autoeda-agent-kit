---
name: autoeda-architecture
description: >-
  Design, inspect, and validate electronics system architecture, functional blocks
  (IEC 81346 / IEC 61082-1), ports, buses/ICD, voltage-domain level shifting, and
  ERC checks (ARC-001..ARC-026) in AutoEDA via MCP.
license: MIT
compatibility: AutoEDA MCP >= 4.0.0 (Streamable HTTP + OAuth 2.1).
metadata:
  author: AutoEDA
  version: "3.2.0"
---

# AutoEDA Architecture & ICD

Design and audit electronic block diagrams, electrical interfaces (ICD), and deterministic ERC rules (`ARC-001..ARC-026`) using `toolset=architecture` and the shared rules in `autoeda-mcp`.

## 1. Context Loading (Token & CPU Efficient)

1. Read topology/status first with `get_architecture_overview({ projectId, includeIcd: false, includeFindings: false })` (`includeIcd` and `includeFindings` default to `true` and return large unpaginated arrays).
   - Only call `compute_context({ projectId, module: "architecture", includeIcd: false, includeLayout: false, findingsLimit: 30 })` if status is `MISSING` or `STALE`. Never pass `force: true` on a `FRESH` snapshot.
   - To inspect `interfaceContracts` without downloading the full payload, use `get_architecture_overview({ projectId, includeIcd: false, includeFindings: false, includeInterfaceContracts: true })`. Request `detail: "full"` with `includeLayout: false` only when you need `requirementLinks`, `componentsByBlock`, `powerByBlock`, or full `engineering` specs. Use `findingsLimit` / `findingsOffset` when paging large ERC lists.
2. Load only the cross-module inputs needed for the current edit:
   - Requirements: use `get_requirements_context({ projectId })` or `get_entities({ projectId, type: "requirement" })` (keep default `compact: true`; never bulk-fetch `compact: false`).
   - Power rails: call `get_power_budget({ projectId })` only when defining or auditing `power_in`/`power_out` rails (`railId`).
   - Relations: avoid unfiltered `list_relations({ projectId })` across the whole project; read `requirementLinks` from `detail: "full"` or filter `list_relations` by `entityId` / `relationType`.

## 2. Core Workflow

1. **Standard Block Partitioning (IEC 81346-1/-2 & IEC 61082-1):**
   - Model hardware functional subsystems (`type: "architecture"`, `data.kind: "block"`) using official `data.category` presets (`Alimentación`, `Procesamiento`, `Sensores`, `Actuadores`, `Comunicaciones`, `Interfaces`, `Almacenamiento`, `Audio`, `Display`, `Otros`) and `data.blockType` (`functional` | `physical` | `external`). Never impose software layers (`L0/L1/L2`) onto hardware blocks.
   - Enforce objective split boundaries: separate blocks across galvanic isolation, voltage-domain conversion stages, sensitive analog/RF vs. noisy switching/power domains, and distinct safety boundaries. Keep a 1:1 mapping with hierarchical schematic sheets — avoid micro-blocks (single passives/LEDs) and mega-blocks (see [Block Partitioning Standard](references/block-partitioning-iec81346.md)).
   - **Existing-project structural audit (mandatory before fixing `ARC-*`):** When auditing an architecture that already has blocks, explicitly audit partitioning before jumping straight to `ARC-*` metadata fixes: (a) check for missing `external` off-board blocks at physical boundaries, (b) verify every block's `data.category` matches IEC 81346-2, (c) flag over-fragmented peers of the same class/voltage/GND or flat multi-block subsystems lacking `parentId` hierarchy vs. 1:1 schematic sheets, and (d) verify `REQ-*` traceability (`ARC-001`). Prefer non-destructive `parentId` grouping when existing `blockId` references span Components/Power/Pinout, and always report destructive block merges/deletes to the engineer for explicit confirmation.
2. **Ports, Protection & Progressive Fidelity:** Define explicit ports (`direction`: `in|out|inout|power_in|power_out`, `drive`, `voltageV`, guaranteed limits, `groundDomain`) and verify TX/RX evidence. Apply the standard conditioning/protection matrix (IEC 61000-4-x, IEC 60664-1, back-powering `powerOff`) and populate `engineering` budgets (`transport`, `resources`, `latency`, `states`, `analog`) only when driven by quantitative `REQ-*` or shared critical paths (see [Buses and ICD §5](references/buses-and-icd.md)).
3. **Standard Connections & Buses (IEC 61082-1 & ICD):**
   - Model **functional channels and shared buses**, never individual pin wires (e.g., 1 I²C `bus` instead of separate `SDA`/`SCL` lines; bundle related GPIO/analog lines with `signalCount` and leave pin-level nets to Pinout).
   - Use `data.kind: "connection"` for 1:1 point-to-point links (power rails with `railId`, UART, USB, SWD/JTAG, clock, RF, analog channel, control/reset) and `data.kind: "bus"` for shared multipoint topologies (`I²C`, `SMBUS`, multi-slave `SPI`/`QSPI`, `CAN`/`CAN-FD`, `RS-485`/`422`, `I²S`/`TDM`) with explicit `members[]` (`blockId`, `portId`, `role`).
   - Always use official `connectionType`/`busType` presets (`Alimentación`, `I²C`, `SPI`, `UART`, `CAN`, `USB`, `I²S`, `Ethernet`, `RS-485`, `LIN`, `SWD/JTAG`, `MIPI`, `PWM`, `GPIO`, `Reloj`, `RF`, `Señales digitales`, `Señales analógicas`), set `protocolId` on typed buses, wire `fromPortId`/`toPortId` and `railId` on power feeds from the first batch, and declare `medium`, `connectorAssembly`, and boundary `conditioning[]` on external links (see [Buses and ICD](references/buses-and-icd.md)).
4. **Interface Contract v2:** For I2C/SMBus, SPI/QSPI/OSPI, UART, I2S/TDM, CAN/CAN-FD (including common-mode window `busBiasMin/Max`, `groundPotentialDifferenceMin/Max`, `commonModeNoise`, `commonModeMin/Max` checked by `IC-CAN-PHYSICAL`), RS-485/422, `ANALOG`, `USB`, `USB_PD`, `PWM` and `GPIO_CTRL`, populate `interfaceContract` with `contractVersion: 2`, typed profile, endpoint/segment IDs, and evidence refs. Inspect `interfaceContracts` lightly via `get_architecture_overview({ projectId, includeIcd: false, includeFindings: false, includeInterfaceContracts: true })`.
   - Use the five additional profiles only for explicit contracts or critical controls. Keep simple signals unblocked. Report `DATA_REQUIRED` when a required limit or evidence is missing.
5. **Single Atomic Batch Persistence & Traceability:** Create blocks (with their ports), connections/buses (with `fromPortId`/`toPortId` and `railId`), and traceability relations (`allocates`/`implements` to `REQ-*`, rail links to `PWR-*`) in **one** `create_proposal` (`propose`) or `mutate_project` (`edit`) batch using `tempId` / `$<tempId>` to avoid multi-round recomputes.
6. **Verify ERC & Cross-Module (No Duplicate Compute):**
   - After writes, run **one** `compute_context({ projectId, module: "architecture", includeIcd: false, includeLayout: false, findingsLimit: 50 })` — it already materializes and returns `ARC-001..ARC-026` findings. Do **not** also call `validate_project({ projectId, module: "architecture" })` right afterward (that triggers a redundant full server evaluation).
   - Call `validate_project({ projectId, module: "cross_module" })` only at milestone/gate checks to evaluate `XMOD-001..XMOD-017` and `XMOD-PIN-BOM`. Review `XMOD-017` at project level and inspect the specific requirement IDs it identifies; an allocation alone does not establish which input limit was violated.
7. **Optional trade studies.** Use `get_architecture_overview({ projectId, detail: "summary", includeIcd: false, includeFindings: false })` to inspect `tradeStudies`. Compare `winnerId`, `selectedAlternativeId`, `sensitivityMarginPct` and `diagnostics`. Request `detail: "full"` for scores and evidence. Follow the [decision workflow](references/buses-and-icd.md) for drafts.

## 3. Domain Rules & Governance

- Apply domain-specific isolation, ESD, power, and bus rules from `autoeda-requirements/references/domains/` (`industrial-24v-plc.md`, `automotive-12v-24v.md`, `medical-safety-isolated.md`, `audio-precision-analog.md`, `battery-portable.md`, `iot-rf-low-power.md`, `motor-drive-robotics.md`, `usb-pd-power-delivery.md`).
- Never approve proposals, mark `human_verified`, or self-assign tasks; human approval governs block granularity and architecture baselines.
- When previewing documentation with `render_document({ kind: "design_package", sections: [...] })`, note that metadata-only `overview` has `not_evaluated` global validation and cannot replace `validate_project`.
