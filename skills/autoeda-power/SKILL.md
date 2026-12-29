---
name: autoeda-power
description: >-
  Model, analyze, and audit power trees, sources, regulators, load profiles,
  efficiency/thermal dissipation, power sequencing, and deterministic PWR-001..PWR-036
  checks in AutoEDA via MCP.
license: MIT
compatibility: AutoEDA MCP >= 4.0.0 (Streamable HTTP + OAuth 2.1).
metadata:
  author: AutoEDA
  version: "4.2.2"
---

# AutoEDA Power Budget & Rails

Model power sources, conversion stages, operating modes, and worst-case current/thermal margins using `toolset=power` and the shared rules in `autoeda-mcp`.

## 1. Context Loading

1. Read `get_power_budget({ projectId, detail: "summary" })` (run `compute_context({ projectId, module: "power" })` if `MISSING` or `STALE`; request `detail: "full"` only when inspecting per-mode traces or raw analyses).
2. Cross-check voltage/autonomy/thermal requirements (`get_entities({ projectId, type: "requirement" })`), architecture interfaces (`get_architecture_overview`), and regulator/inductor/TVS margins (`get_bom`).

## 2. Core Workflow

1. **Sources First:** Define every primary source (USB-C/PD, DC 24 V bus, Li-Ion pack, PoE, solar) with realistic min/nom/max voltages, current limit, and energy capacity.
2. **Conversion Topology & Efficiency:** Use measured or guaranteed efficiency at operating load for switching stages and dropout and ground current for LDOs (see [Power Budget Methodology](references/power-budget-methodology.md)).
3. **Loads & Operating Modes:** Capture continuous, peak/burst, and deep-sleep currents per subsystem across project modes (`sleep`, `nominal`, `peak`).
4. **Margins, Battery, Thermal & ESD Check:** Verify converter headroom, startup inrush, brownout at `Vin_min`, battery loaded cutoff (`battery.internalResistanceOhm`, `battery.cutoffV`), mutual exclusion (`power_load.model.exclusiveGroup`, including across sibling rails), steady-state ESD back-powering on disabled rails (`power_rail.model.reverseA`, `PWR-026`), and LDO/FET thermal dissipation at `Tamb_max` with JEDEC/PCB basis (`thermal.jedecCondition`: `jesd51_3_1s` | `jesd51_7_2s2p` | `custom_pcb`, `thermal.pcbCopperProfile`: `standard` | `compact_pcb`, `thermal.psiJtCPerW`). Check coincident voltage and current, curve breakpoints and interior loss maxima. A point observation cannot certify other conditions or a range. Record lab case-top $\Psi_{JT}$ checks in `power_verification.labThermal`.
5. **Persist & Recompute:** Persist changes coherently via `create_proposal` (`propose`), `mutate_project` (`edit`), or `submit_technical_evidence` (`targetKind: "power"`, supports `rating`, `thermal`, `battery`, `labThermal`, `ioElectrical`, `model`; defaults to proposal unless `applyDirectly: true` with `edit`). Then run `compute_context({ projectId, module: "power" })` and `validate_project({ projectId, module: "power" })` to verify `PWR-001..PWR-036`. When `PWR-026` returns `DATA_REQUIRED`, inspect linked `missingDataRequestIds` for `bleedResistanceMax`/`porVoltageMin`.

## 3. Domain Rules & Precision

Topology identifiers: `ldo`, `buck`, `boost`, `buck_boost`, `load_switch`, `direct`, `other`.
The `other` identifier records an unsupported topology and leaves conversion unresolved. Check the active schema and engine version before relying on this guide. Audit against independent circuit calculations and component data, including mixed source extremes, simultaneous ramps and battery terminal voltage at peak power.

Set `rating.efficiencyBasis` to `total` for measured input-to-output efficiency or `stage` when quiescent draw is separate. Record the applicable current range and board reference. Use `thermal.externalLossW` only for losses proven outside the IC. Link `specId` to the exact operating mode through its `context.modeId`. Text alone cannot bind a mode. Report unknown thermal or current evidence as incomplete.

- Consult `autoeda-requirements/references/domains/` (`battery-portable.md`, `usb-pd-power-delivery.md`, `automotive-12v-24v.md`, `industrial-24v-plc.md`) for surge, load-dump, and protection criteria.
- Mark unverified efficiency or current estimates explicitly as assumptions; never fabricate datasheet limits.
- For runtime, compute the average battery current budget as usable charge (mAh) divided by target duration (h). Label a nominal-capacity calculation as an ideal reference. Resolve the allowable latency, association, receive availability and transmission schedule before choosing a radio duty cycle. A permanent connection alone does not specify continuous reception or current.
- Integrate battery-side current over each mode, including wake-up, retries and sleep. For a repeating cycle use Σ(I × Δt) / cycle duration with consistent time units. Refer rail loads to the battery through voltage and conversion losses, accounting for quiescent draw once. Check peak voltage drop and cutoff separately.
- Rule out a configuration on charge grounds only when a supported lower bound on required charge exceeds the upper bound on usable charge for the same conditions. A worst-case overrun alone means the target is not guaranteed. To substantiate the charge budget across the specified range, compare the upper demand with the lower available charge including required margins. Otherwise request the missing battery data and a measured or bounded load profile. Do not force a change in capacity, latency or runtime based on typical radio current.
- Power outputs round derived display values to 12 significant digits while preserving nano/micro values; underlying comparison thresholds remain exact.
- **Executive Summary First (Before Equations & Tables):** Begin every power or runtime feasibility conclusion with a compact **3-line executive block BEFORE formulas or tables**: (1) **Decisión permitida:** one direct sentence stating whether the configuration is viable, ruled out, or unresolved (when bounds are missing, state explicitly *"No se puede confirmar ni descartar todavía…"* so an open result is never misread as permission to adopt or reject an architecture), (2) **Evidencia que falta:** concise list of the missing battery, radio/load profile, regulator, or bench-measurement data, and (3) **Siguiente acción:** 1–3 concrete actions phrased with explicit action verbs (*aportar*, *medir*, *definir*, *recalcular*), followed by the supporting math and details below.
