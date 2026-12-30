# Component Selection, Derating & AML Reference

> Cross-reference parts in AutoEDA against electrical margins, package assembly limits, and supply continuity.

## 1. Standard Derating Baselines (IPC-9592B / ECSS-Q-ST-30-11C / NASA EEE-INST-002)

Apply these default stress limits whenever project requirements (`REQ-*`) do not mandate stricter margins:

| Component Class | Standard Stress Limit (Baseline) | Critical Derating Check & Frequent Trap |
| :--- | :--- | :--- |
| **MLCC Capacitors** | `V_op <= 50–60% V_rated` (Class II `X5R`/`X7R`); `<= 75%` (`C0G`/`NP0`) | Effective capacitance at DC bias + AC ripple + Temp class. Use the exact MPN’s [bias curve](https://www.murata.com/en-global/support/faqs/capacitor/ceramiccapacitor/char/0005) at operating voltage and temperature; a typical curve alone cannot guarantee minimum effective capacitance. |
| **Electrolytic / Polymer** | `V_op <= 60–70% V_rated` (Aluminum) / `<= 80%` (Polymer); `I_ripple <= 80%` | Rated voltage >= 1.5x–2x steady bus, RMS ripple current at `Tamb_max`, lifetime hours. Trap: missing ESR margin for buck stability or dry-out near power stages. |
| **Resistors** | `P_op <= 50% P_rated` (derated linearly above rated `Tamb`, typically `70 °C`); `V_op <= 75% V_max` | Pulse power & working voltage on high-voltage dividers (`0402` working voltage is often only `50 V`). Check maximum resistance and current separately for a [nominal zero-ohm link](https://www.vishay.com/docs/20035/dcrcwe3.pdf#page=3). |
| **MOSFETs / Switches** | `Vds_peak <= 75–80% Vds_max`; `Id_steady <= 75%`; `Tj <= Tj_max - 20 °C` (or `<= 125 °C` max) | `Vds_max` vs ringing + surge, `Rdson` at `Tj_max` (not `25 °C`), SOA during hot-plug/linear inrush or inductive switching. |
| **Inductors** | `I_peak_startup <= 80% Isat`; `I_rms <= 80% Irms_rated` | Compare peak including startup to `Isat` at the stated temperature and [inductance drop criterion](https://www.coilcraft.com/en-us/resources/application-notes/getting-started-an-introduction-to-inductor-specif/) (e.g. 10%, 20% or 30%). Check RMS current separately against `Irms` and allowed temperature rise. |
| **Diodes / TVS / ESD** | `V_RWM >= 1.1x Vin_max_steady`; `V_C < 85–90%` downstream AMR; `I_f <= 75%` | Continuous conduction when `V_RWM` sits below charger/adapter tolerance; thermal runaway on Schottky reverse leakage at high `Tj`. |
| **ICs / Regulators** | `V_in`, `I_out` strictly within ROC; `Tj <= Tj_max - 15..20 °C` (target `<= 105 °C` industrial) | Never use AMR as operating bounds; verify dropout and power dissipation at worst-case `Vin_max`, `Iout_max`, and `Tamb_max`. |
| **Opto / Digital Isolators** | `V_op <= VIORM`; creepage/clearance per IEC 60664-1 / 62368-1 / 60601-1 | `VIORM`, CMTI (kV/µs), wide-body package (`SOIC-8W`/`SOIC-16W`), temperature grade. Narrow-body packages often violate required `MOPP`/`MOOP` creepage. |

## 2. Group Modeling (`kind: "group"`) & ActiveBOM / AML Curation (IEC 62402)

### 2.1 When to Create `kind: "group"` vs Standalone `kind: "component"`

- **Always create a `kind: "group"` entity** (`componentId`, `alternativeIds[]`, `blockId`) for:
  1. Every active IC (`isIC: true`, `status: "seleccionado"`) — required for Pinout eligibility and `analyze_impact({ kind: "replacement", groupId })`.
  2. Every critical / single-source functional part (PMIC, regulator, transceiver, isolator, sensor, crystal/oscillator, custom connector) that participates in candidate comparison or AML tracking.
- **Standalone `kind: "component"` (with `blockId` or `parentId`):** acceptable for generic multi-source passives (standard `0402`/`0603` resistors, MLCCs, ferrite beads, jellybean diodes) unless a specific passive is critical (e.g., precision current-sense shunt, high-voltage safety capacitor).

### 2.2 AML Obsolescence & Alternate Policy (IEC 62402)

- Classify parts into **Critical / Single-Source** (MCU, PMIC, RF module, sensor, custom connector, `nrnd` risk) vs **Standard / Multi-Source** (passives, jellybean LDOs, logic gates).
- For every critical part:
  - Verify active lifecycle status (`lifecycleStatus: "active"`; flag `nrnd`, reject `eol`/`obsolete`).
  - Record at least one drop-in or schematic-reviewed alternate in `group.alternativeIds[]` when available, verifying pinout compatibility (`EP` thermal pad, enable polarity, package pitch) with `analyze_impact({ kind: "replacement", ... })`.
  - Check operating temperature range against project requirements via `get_entities({ projectId, type: "requirement" })`. Only use `get_requirements_context` in an authorized toolset that exposes it, such as `requirements`. Record missing environmental limits before recommending a part.
  - Decode package dimensions with manufacturer data. [TDK C0603X5R1A104K030BC](https://product.tdk.com/en/search/capacitor/ceramic/mlcc/info?part_no=C0603X5R1A104K030BC) uses metric 0603 (EIA 0201).

## 3. MCP Usage Notes

- Run explicit commercial lookups with `refresh_supplier_parts` (`compact: true`, `bypassCache: false`, `limit: 5` on `search`) and inspect filtered persisted observations with `get_supplier_snapshot` (`entityId` or `lcscCode`) before updating `supplier` fields so `lcscCode`, `stock`, `moq`, `priceBreaks`, and `libraryType` reflect observed supplier state (`queryId`, `checkedAt`). See [Component Research Protocol v2.4](component-research-v2.4.md).
- Use `get_entities` (`type: "component"` or `entityId`), `validate_project({ projectId, module: "components" })`, and `get_bom` / `compute_context({ projectId, module: "bom", boards, mode })` to inspect MPN, `variant`, manufacturer, category, footprint, `lifecycleStatus` (`active`, `nrnd`, `eol`, `obsolete`, `unknown`), `ratings`, `provenance`, MOQ/pricing (`economic` vs `standard`), and checks (`COMP-001..COMP-007`, `COMP-PKG-MISMATCH`, `COMP-RATINGS`, `COMP-PROVENANCE`, `COMP-REQ-001..003`, `BOM-001..BOM-005`, `BOM-LIBTYPE-UNKNOWN`, `BOM-MODE-COMPAT`).
- Link components/groups to `architecture` (`kind: "block"`), `power` (`kind: "power_rail"`), or `requirement` entities inside `mutate_project` (`edit`, `"create_relation"`) or `create_proposal` (`tempId` / `$<tempId>`) to expose BOM impact when specs change.
- For bulk field cleanup under explicit `edit` permission, use `mutate_project` (`dryRun: true` first to pre-check contracts; supports `patch` with `expectedVersion` and `idempotencyKey`, max 10 ops per call) conservatively and verify diffs afterward.

## 4. Electrical Eligibility

Use `basisByQuantity` or `limitBasis` for the electrical bounds used for selection. Keep absolute stress limits separate from guaranteed operation. Use `deratingPct` on current or power capacity, and check startup demand as well as steady load. For passive values, supply guaranteed tolerance and any applicable aging and drift. Operating ambient limits cannot establish junction temperature. When a power verification targets one specification, keep its rail association scoped to that `specId`.

Treat a missing evaluation, missing required evidence, a redesign, a discarded variant and end-of-life or obsolete status as reasons to withhold a recommendation. Local `SEL-REQ` identifiers are research notes. The engine emits `COMP-REQ-001`, `COMP-REQ-002` and `COMP-REQ-003` for requirement checks.
