# Component Selection, Derating & AML Reference

> Cross-reference parts in AutoEDA against electrical margins, package assembly limits, and supply continuity.

## 1. Electrical & Thermal Derating Checklist

| Component Class | Critical Derating Check | Frequent Trap to Catch |
|---|---|---|
| **MLCC Capacitors** | Effective capacitance at DC bias + AC ripple + Temp class (`X5R`/`X7R`/`C0G`) | Use the exact MPN’s [bias curve](https://www.murata.com/en-global/support/faqs/capacitor/ceramiccapacitor/char/0005) at operating voltage and temperature. A typical curve alone cannot guarantee minimum effective capacitance. |
| **Electrolytic / Polymer** | Rated voltage >= 1.5x–2x steady bus, RMS ripple current at `Tamb_max`, lifetime (hours) | Missing ESR margin for buck stability or dry-out near power stages |
| **MOSFETs / Switches** | `Vds_max` vs ringing + surge, `Rdson` at `Tj_max` (not `25 °C`), SOA during hot-plug | Under-rating `SOA` during linear inrush or inductive switching |
| **Inductors** | Compare peak including startup to `Isat` at the stated temperature and [inductance drop criterion](https://www.coilcraft.com/en-us/resources/application-notes/getting-started-an-introduction-to-inductor-specif/) (e.g. 10%, 20% or 30%). Check RMS current separately against `Irms` and its allowed temperature rise. | Saturating at worst-case `Vin_min` / overload |
| **TVS / ESD** | `V_RWM` > `Vin_max_steady` (incl. load-dump/charging), `V_C` < downstream abs max rating | Continuous conduction when `V_RWM` sits below charger/adapter tolerance |
| **Opto / Digital Isolators** | `VIORM`, CMTI (kV/µs), creepage package (`SOIC-8W`/`SOIC-16W`), temperature grade | Narrow-body package violating required `MOPP`/`MOOP` or IEC creepage |

## 2. ActiveBOM / AML Curation

- Classify parts into **Critical / Single-Source** (MCU, PMIC, RF module, sensor, custom connector) vs **Standard / Multi-Source** (passives, jellybean LDOs, logic gates).
- For every critical part:
  - Verify active lifecycle status (avoid `NRND`, `Last Time Buy`, or `Obsolete`).
  - Record at least one drop-in or schematic-reviewed alternate when available, checking pinout compatibility (`EP` thermal pad, enable polarity, package pitch).
  - Check the operating temperature range against project requirements via `get_entities({ projectId, type: "requirement" })`. Only use `get_requirements_context` in an authorized toolset that exposes it, such as `requirements`. Record missing environmental limits before recommending a part.
  - Decode package dimensions with manufacturer data. [TDK C0603X5R1A104K030BC](https://product.tdk.com/en/search/capacitor/ceramic/mlcc/info?part_no=C0603X5R1A104K030BC) uses metric 0603 (EIA 0201). Check maximum resistance and current separately for a [nominal zero-ohm link](https://www.vishay.com/docs/20035/dcrcwe3.pdf#page=3).

## 3. MCP Usage Notes

- Run explicit commercial lookups with `refresh_supplier_parts` (and inspect persisted observations with `get_supplier_snapshot`) before updating `supplier` fields so `lcscCode`, `stock`, `moq`, `priceBreaks`, and `libraryType` reflect observed supplier state (`queryId`, `checkedAt`). See [Component Research Protocol v2.4](component-research-v2.4.md).
- Use `get_entities` (`type: "component"` or `entityId`), and `get_bom` to inspect MPN, `variant`, manufacturer, category, footprint, `lifecycleStatus` (`active`, `nrnd`, `eol`, `obsolete`, `unknown`), `ratings`, `provenance`, MOQ/pricing (`economic` vs `standard`), and checks (`COMP-001..COMP-007`, `COMP-PKG-MISMATCH`, `COMP-RATINGS`, `COMP-PROVENANCE`, `BOM-001..BOM-005`, `BOM-LIBTYPE-UNKNOWN`, `BOM-MODE-COMPAT`).
- Link components to `architecture` (`kind: "block"`), `power` (`kind: "power_rail"`), or `requirement` entities inside `mutate_project` (`edit`, `"create_relation"`) or `create_proposal` (`tempId` / `$<tempId>`) to expose BOM impact when specs change.
- For bulk field cleanup under explicit `edit` permission, use `mutate_project` (`dryRun: true` first to pre-check contracts; supports `patch` with `expectedVersion` and `idempotencyKey`) conservatively and verify diffs afterward.

## Electrical eligibility

Use `basisByQuantity` or `limitBasis` for the electrical bounds used for selection. Keep absolute stress limits separate from guaranteed operation. Use `deratingPct` on current or power capacity, and check startup demand as well as steady load. For passive values, supply guaranteed tolerance and any applicable aging and drift. Operating ambient limits cannot establish junction temperature. When a power verification targets one specification, keep its rail association scoped to that `specId`.

Treat a missing evaluation, missing required evidence, a redesign, a discarded variant and end-of-life or obsolete status as reasons to withhold a recommendation. Local SEL-REQ identifiers are research notes. The engine emits COMP-REQ-001, COMP-REQ-002 and COMP-REQ-003 for requirement checks.
