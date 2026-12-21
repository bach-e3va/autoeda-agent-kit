# Buses, ICD & Architecture ERC Reference

> Use this reference alongside `get_architecture_overview` and `list_relations` to ensure every interface in AutoEDA has complete electrical and protocol contracts.

## 1. Block & Port Modeling Checklist

- Every hardware block (`type: "architecture"`, `data.kind: "block"`) should identify:
  - Functional role (Controller, Sensor/AFE, Power Stage, Transceiver, Isolation Barrier, Connector/Test).
  - Supply rail reference matching a rail in Alimentación (`get_power_budget`).
  - Explicit ports for power, ground/reference domain, digital buses, analog signals, and external connectors.
- Each port should specify:
  - Name matching schematic/datasheet naming (`I2C1_SDA/SCL`, `SPI2`, `CAN_FD`, `AIN0_DIFF`, `USB_DP/DM`).
  - Signal class / bus protocol and exact direction enum (`in`, `out`, `inout`, `power_in`, `power_out`).
  - Nominal I/O or signal voltage domain (`1.8 V`, `3.3 V`, `5 V`, `24 V`) to enable deterministic voltage-compatibility ERC checks.

## 2. ICD Contract Completeness by Bus Type

| Interface Class | Mandatory ICD Details to Capture | Common Failure Modes |
|---|---|---|
| **I2C / SMBus** | Bus voltage, pull-up value & source rail, speed (100k/400k/1M), 7-bit addresses, total bus capacitance | Address collisions, missing level shifter between `1.8 V` and `3.3 V`, leak paths when partial rails power down |
| **SPI / QSPI** | Clock rate, CPOL/CPHA mode, CS mapping per slave, max trace length / series damping | Bus contention on MISO (`push-pull` tri-state delay), overshoot at > 20 MHz |
| **UART / RS-485 / CAN-FD** | Baud rate, transceiver failsafe/termination (`120 Ω`), ESD & isolation barrier voltage, common-mode range | Swapped TX/RX, missing common reference or isolated DC-DC rail |
| **USB 2.0 / 3.x / USB-PD** | Role (`UFP`/`DFP`/`DRP`), `90 Ω` diff impedance, ESD capacitance ceiling, `CC`/`VBUS` fault protection | Missing `VBUS`-to-`CC` short tolerance above `5 V` |
| **Analog / Sensor Front-End** | Full-scale voltage/current, source impedance, bandwidth/Nyquist anti-aliasing, `Vref` domain | Ground bounce from digital return paths, exceeding absolute max input rating on brownout |

## 3. Resolving Deterministic ERC Findings (`ARC-001..ARC-023`)

1. **Cross-voltage connections:** Insert an explicit level shifter block, open-drain pull-up justification, or resistor divider where valid, rather than silencing the mismatch.
2. **Dangling / single-ended ports:** Connect external ports to explicit connector blocks or mark unused optional interfaces clearly.
3. **Orphan blocks without traceability:** Allocate an active requirement to the block with `allocates` or link the implementing block to the requirement with `implements`. A `related_to` link provides context only.
4. **Isolation boundaries:** Keep isolated grounds separated in block descriptions and connection metadata, documenting creepage/clearance requirements.


## Conditioning and rule identity (MCP 1.8)

`conditioning` is an array of objects, not a string. Allowed kinds: `level_shifter`, `pull_up`, `pull_down`, `divider`, `buffer`, `op_amp`, `transistor`, `bus_driver`, `protection`, `filter`, `termination`. Optional evidence fields include `componentId`, `instanceId`, `refDes`, `resistanceOhm`, `ratio`, `targetVoltageV`, and `notes`.

Examples: `{ "kind": "pull_up", "resistanceOhm": 4700, "componentId": "resistor-id" }`; `{ "kind": "level_shifter", "componentId": "translator-id" }`; `{ "kind": "divider", "ratio": 0.66, "componentId": "divider-id" }`; `{ "kind": "protection", "componentId": "tvs-id" }`.

A divider mitigates only unidirectional high-to-low signal conversion. Logical conditioning never replaces a power regulator. Missing component evidence remains visible. ARC-014 covers protocol compatibility; ARC-015 covers pull-ups (including explicitly linked Pinout signals); ARC-016 requests engineering review for external/high-voltage interfaces and differential termination. These warnings do not certify safety compliance.

Differential termination uses typed conditioning, e.g. `{ "kind": "termination", "componentId": "termination-resistor", "resistanceOhm": 120 }`. Descriptive text alone does not prove termination.

## Engineering budgets

- ARC-017 checks active assignments, latency and shared transport capacity. Declare common traffic without a scenario and use named scenarios only for mutually exclusive cases. Budget occupancy per flow and direction. A one-byte addressed I²C transfer needs at least 18 clocks including ACK slots. Use the physical frame and any additional wait times.
- ARC-018 checks shared resources. ARC-019 checks latency dependencies and deadlines. ARC-020 checks power availability through the parent chain, reset and clock conditions.
- ARC-021 checks sampling, acquisition and analog error. ARC-022 checks protection evidence. ARC-023 checks individual conductors and their electrical limits. Confirm actual interface timing and protection on hardware.
