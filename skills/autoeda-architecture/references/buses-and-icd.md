# Buses, ICD & Architecture ERC Reference

> Use this reference alongside `get_architecture_overview` and `list_relations` to ensure every interface in AutoEDA has complete electrical and protocol contracts.

## 1. Block & Port Modeling Checklist

- Every hardware block (`type: "architecture"`, `data.kind: "block"`) should identify:
  - Functional class mapped to AutoEDA `data.category` (`Alimentación`, `Procesamiento`, `Sensores`, `Actuadores`, `Comunicaciones`, `Interfaces`, `Almacenamiento`, `Audio`, `Display`, `Otros`) and `data.blockType` (`functional` | `physical` | `external`) per [Block Partitioning Standard](block-partitioning-iec81346.md).
  - Supply rail reference matching a rail in Alimentación (`get_power_budget`).
  - Explicit ports for power, ground/reference domain, digital buses, analog signals, and external connectors.
- Each port should specify:
  - Name matching schematic/datasheet naming (`I2C1_SDA/SCL`, `SPI2`, `CAN_FD`, `AIN0_DIFF`, `USB_DP/DM`).
  - Signal class / bus protocol and exact direction enum (`in`, `out`, `inout`, `power_in`, `power_out`).
  - Nominal I/O or signal voltage domain (`1.8 V`, `3.3 V`, `5 V`, `24 V`) to enable deterministic voltage-compatibility ERC checks.

## 2. Standard Connection & Bus Modeling Rules (IEC 61082-1 & ISO/IEC/IEEE 15288 ICD)

Apply these objective rules so different agents draw equivalent architecture diagrams without wire clutter or missing-port rework:

1. **Channels and buses, never individual wires (IEC 61082-1):** Represent each logical interface as one `connection` or `bus` (e.g., 1 I²C `bus` instead of separate `SDA`/`SCL` lines; group related GPIO or analog channels with `signalCount`). Individual pin-level nets belong in Pinout.
2. **Strict `connection` vs `bus` rule:**
   - Use `data.kind: "connection"` for **1:1 point-to-point** links: power distribution (`connectionType: "Alimentación"` with `railId`, `power_out` -> `power_in`), UART, USB, SWD/JTAG, clock, RF, single analog channel, reset/control.
   - Use `data.kind: "bus"` for **multipoint / shared bus** topologies (`I²C`, `SMBUS`, multi-slave `SPI`/`QSPI`/`OSPI`, `CAN`/`CAN-FD`, `RS-485`/`422`, `I²S`/`TDM`) listing all `members[]` (`blockId`, `portId`, `role`).
3. **Official presets, typed `protocolId`, and wired ports on the first pass:**
   - Use exact `connectionType`/`busType` presets: `Alimentación`, `I²C`, `SPI`, `UART`, `CAN`, `USB`, `I²S`, `Ethernet`, `RS-485`, `LIN`, `SWD/JTAG`, `MIPI`, `PWM`, `GPIO`, `Reloj`, `RF`, `Señales digitales`, `Señales analógicas`.
   - Set `protocolId` (`I2C`, `SMBUS`, `SPI`, `QSPI`, `OSPI`, `UART`, `I2S`, `TDM`, `CAN`, `CAN_FD`, `RS485`, `RS422`) on typed buses and connect explicit `fromPortId`/`toPortId` (or `members[].portId`) inside the same atomic batch as the blocks.
4. **Power tree & external boundaries:**
   - Every `Alimentación` stage must connect its rails (`railId`) to each powered consumer block (`ARC-020`).
   - Every link crossing to a `blockType: "external"` block must declare `medium` (`cable`, `harness`, `board_to_board`, `wireless`), `connectorAssembly` when applicable, and boundary `conditioning[]` (`protection`, `termination`).

## 3. ICD Contract Completeness by Bus Type

| Interface Class | Mandatory ICD Details to Capture | Common Failure Modes |
|---|---|---|
| **I2C / SMBus** | Bus voltage, pull-up value & source rail, speed (100k/400k/1M), 7-bit addresses, total bus capacitance | Address collisions, missing level shifter between `1.8 V` and `3.3 V`, leak paths when partial rails power down |
| **SPI / QSPI** | Clock rate, CPOL/CPHA mode, CS mapping per slave, max trace length / series damping | Bus contention on MISO (`push-pull` tri-state delay), overshoot at > 20 MHz |
| **UART / RS-485 / CAN-FD** | Baud rate, transceiver failsafe/termination (`120 Ω`), ESD & isolation barrier voltage, common-mode range | Swapped TX/RX, missing common reference or isolated DC-DC rail |
| **USB 2.0 / 3.x / USB-PD** | Role (`UFP`/`DFP`/`DRP`), `90 Ω` diff impedance, ESD capacitance ceiling, `CC`/`VBUS` fault protection | Missing `VBUS`-to-`CC` short tolerance above `5 V` |
| **Analog / Sensor Front-End** | Full-scale voltage/current, source impedance, bandwidth/Nyquist anti-aliasing, `Vref` domain | Ground bounce from digital return paths, exceeding absolute max input rating on brownout |

For I²C low, budget each possible driver against the sum of pull-up currents at maximum supply and minimum resistance plus worst-case leakage sourced by every other connected terminal. Exclude the active driver's own input leakage. If leakage consumes IOL, the pull-up window is empty. With 3.3 V, VOL = 0.4 V, 970 Ω and two 10 µA leakages the sink needs 3.010 mA, exceeding 3 mA. For high, check leakage sinking current at minimum supply and maximum resistance, VIH, rise time, bus capacitance and switch states.

## 4. Resolving Deterministic ERC Findings (`ARC-001..ARC-026`)

1. **Cross-voltage connections:** Insert an explicit level shifter block, open-drain pull-up justification, or resistor divider where valid, rather than silencing the mismatch.
2. **Dangling / single-ended ports:** Connect external ports to explicit connector blocks or mark unused optional interfaces clearly.
3. **Orphan blocks without traceability:** Allocate an active requirement to the block with `allocates` or link the implementing block to the requirement with `implements`. A `related_to` link provides context only.
4. **Isolation boundaries:** Keep isolated grounds separated in block descriptions and connection metadata, documenting creepage/clearance requirements.

## 5. Conditioning, Protection & Progressive Fidelity Matrix

### 5.1 Conditioning & Protection Selection (IEC 61000-4-2/-4/-5, IEC 60664-1 / 62368-1 / 60601-1)

| Boundary / Condition | Required Action & Typed Fields | Avoid |
| :--- | :--- | :--- |
| **Bidirectional or open-drain cross-voltage** (I²C/SMBus, fast SPI/UART) | Use `{ "kind": "level_shifter" }` (with `componentId` once chosen) | Never use `divider` on bidirectional or high-speed links |
| **Unidirectional high-to-low slow signal** | `level_shifter` or `{ "kind": "divider", "ratio": ... }` + `engineering.divider` check | Never use logical conditioning as a power regulator |
| **Partial power-down / back-powering risk** (active neighbor -> unpowered block) | Document `engineering.powerOff` (`sourceActive`, `clampV`, `seriesMinOhm`, `injectionLimitA`) or partial-power-down isolation/buffer | Leaving unpowered I/O clamp paths undocumented |
| **External signal link** (`blockType: "external"`, `cable`/`harness`) | `{ "kind": "protection" }` + `engineering.protection[]` (`exposure: "esd"`, IEC 61000-4-2) + explicit ground return in `connectorAssembly.pins[]` (`ARC-024..026`) | External connectors without ESD or ground return |
| **External power / field bus** (24 V PLC, automotive, CAN, RS-485) | Add `surge` (IEC 61000-4-5), `reverse`/`overcurrent` on power entry, and `{ "kind": "termination", "resistanceOhm": 120 }` on differential buses; isolate (`isolated: true`, `clearanceMm`) when ground potential difference or safety standard requires it | Relying on descriptive text alone for termination or isolation |

`conditioning` is an array of objects, not a string. Allowed kinds: `level_shifter`, `pull_up`, `pull_down`, `divider`, `buffer`, `op_amp`, `transistor`, `bus_driver`, `protection`, `filter`, `termination`. Optional evidence fields include `componentId`, `instanceId`, `refDes`, `resistanceOhm`, `ratio`, `targetVoltageV`, and `notes`.

Examples: `{ "kind": "pull_up", "resistanceOhm": 4700, "componentId": "resistor-id" }`; `{ "kind": "level_shifter", "componentId": "translator-id" }`; `{ "kind": "divider", "ratio": 0.66, "componentId": "divider-id" }`; `{ "kind": "protection", "componentId": "tvs-id" }`; `{ "kind": "termination", "componentId": "termination-resistor", "resistanceOhm": 120 }`.

Missing component evidence remains visible. ARC-014 covers protocol compatibility; ARC-015 covers pull-ups (including explicitly linked Pinout signals); ARC-016 requests engineering review for external/high-voltage interfaces and differential termination. These warnings do not certify safety compliance.

### 5.2 Progressive Fidelity for `engineering` & Traceability (ISO/IEC/IEEE 15288)

- **Always populate (baseline):** block `ports[]` (`direction`, `voltageV`, `groundDomain`, `drive`), `conditioning[]` on cross-voltage/external links, `interfaceContract` v2 on typed buses, and `allocates` (requirement -> block) / `implements` (block -> requirement) links (`related_to` never counts as coverage).
- **Populate only when driven by quantitative `REQ-*` or shared critical paths:** `engineering.transport`, `resources`, `latency`, `states`, `analog`, and `physicalLink`. Do **not** fabricate placeholder estimates on simple blocks — omit unrequired budget sub-objects to save tokens and avoid false precision.
- **`engineering.decisions[]`:** record only real architectural trade-offs (isolation scheme, bus topology, protection tier) with rejected alternative and evidence.

## Optional architecture decisions

When a comparison matters, propose an `architecture` entity with `kind: "trade_study"`, `schemaVersion: 1`, `code`, `title`, `problemStatement` and the relevant `linkedRequirementIds` and `linkedBlockIds`. Use `draft` or `evaluated` only. Keep existing decisions intact.

- Use stable criterion IDs, explicit units, `direction` (`higher_better` or `lower_better`) and weights `weightPct` totaling 100. Record documented `mandatoryMin` and `mandatoryMax` separately from preferences.
- Give each alternative an ID, name and summary. Key `scores` by criterion ID. Each score carries a value and basis (`measured`, `calculated`, `datasheet` or `estimated`). Cite the source in `note`. Missing evidence stays missing, never zero.
- Report `DATA_REQUIRED` and `disqualified` separately. Use the engine ranking over viable alternatives. Flag `LOW_MARGIN` (less than five percentage points) and `ESTIMATED_WINNER`. A ranking never authorizes a selection.
- Only a human may choose a viable alternative and enter `selectionRationale`. Omit `selectedAlternativeId`, `selectionRationale`, `decidedBy` and `decidedAt` from agent writes. The server records authorship and time.

## 6. Engineering Budgets

- ARC-017 checks active assignments, latency and shared transport capacity. Declare common traffic without a scenario and use named scenarios only for mutually exclusive cases. Verify a transmitter and receiver for every declared direction. Check independent paths before budgeting simultaneous full-duplex traffic. A capacity number cannot establish a return path. A one-byte addressed I²C transfer needs at least 18 clocks including ACK slots. Use the physical frame and any additional wait times.
- ARC-018 checks shared resources. ARC-019 checks latency dependencies and deadlines. ARC-020 checks power availability through the parent chain, reset and clock conditions.
- ARC-021 checks sampling, acquisition and analog error. Record the rate per channel, concurrent converters and maximum rate per converter. Check aggregate demand independently even when source impedance is missing. ARC-022 checks protection evidence. ARC-023 checks individual conductors and their electrical limits. For ground-referenced digital inputs, document both ground domains or a supported signed offset (destination ground minus source ground). Document isolation separately. For block-level input limits, use the block ID as `context.subject`, the port ID as `context.point` and an input direction. Verify the active assignment and inspect `XMOD-017` for actual attribution. Confirm interface timing and protection on hardware.
- ARC-024 checks connector pairs and lifecycle. ARC-025 compares contact current capacity with rail demand. ARC-026 flags duplicate pins, missing differential pair groups and missing ground returns on external interfaces.
