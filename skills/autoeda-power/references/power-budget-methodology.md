# Power Budget & Rail Verification Methodology

> Use this methodology alongside `get_power_budget` to eliminate hidden power bottlenecks before schematic capture.

## 1. Standard Topology Selection & Baseline Margins (IPC-9592B / JEDEC JESD51 / ISO 16750-2 / IEC 61000-4-5)

Use these objective criteria so different agents design consistent power trees before component selection:

| Condition / Need | Preferred `topology` | Baseline Margin & Rationale |
| :--- | :--- | :--- |
| `Vin_min > Vout_max + V_headroom` with significant step-down or load power (`(Vin_max - Vout) × I_out` exceeds thermal budget or efficiency matters) | `buck` | >= 20–30% continuous current headroom (IPC-9592B); `Tj <= Tj_max - 20 °C` at `Tamb_max` |
| `Vin_max < Vout_min` | `boost` | Account for input current amplification `I_in ≈ (Vout × I_out) / (η × Vin_min)` and inductor `Isat` at startup |
| Input range crosses output (`Vin_min < Vout < Vin_max`, e.g., 1S Li-Ion `3.0–4.2 V` -> `3.3 V`) | `buck_boost` | Avoid LDO brownout at low SOC or overvoltage near full charge |
| Low dropout (`Vin_min >= Vout_max + V_do`), low dissipated power (`Tj <= Tj_max - 20 °C`), or low-noise analog/RF post-regulation after a switching pre-regulator | `ldo` | Check worst-case dropout `Vin_min - Vout_max` (`PWR-005`) and thermal dissipation at `Vin_max`, `I_out_max`, `Tamb_max` (JEDEC JESD51-3/-7/-12) |
| Gated power domain (disabled in `sleep` to cut leakage) on an existing regulated rail | `load_switch` | Model `Rds_on` drop, soft-start inrush, and `reverseA` / back-powering when disabled (`PWR-026`) |
| Unregulated direct feed / bus pass-through (with protection) | `direct` | Apply domain transient envelope (ISO 16750-2 / ISO 7637-2 automotive crank & load-dump; IEC 61000-4-5 industrial 24 V surge) |

## 2. Worst-Case vs Typical Engineering Checkpoints

| Parameter | What to Model | Why Typical Values Fail |
|---|---|---|
| **Input source `Vin_min` / `Vin_max`** | Cutoff battery (`3.0 V` Li-Ion), cable IR drop, industrial brownout (`18 V`), automotive crank (`5 V`) | Dropout on LDOs or maximum duty-cycle saturation on Buck stages |
| **Conversion efficiency** | Light-load efficiency in sleep (PFM vs PWM, `Iq`), heavy-load efficiency at `Tamb_max` | Peak 95% curves hide `mA` quiescent losses or inductor DCR heating |
| **Load current profiles** | Continuous RMS vs millisecond TX/motor spikes (`I_peak`) | Current-limit foldback or rail droop causes MCU brownout resets |
| **Thermal dissipation** | `(Vin − Vout) × Iout + Vin × Iground` (LDO) or `Pout × (1/η − 1)` (SMPS, total efficiency) | Compare dissipation including quiescent losses with `(Tj_max - Tamb_max) / R_thetaJA` for the actual board |

For stage-only efficiency add `Vin × Iq` separately. Total efficiency already includes it. Check the declared voltage, current and temperature domain. Compare the average and peak loads, all intervening efficiency knots, and any interior loss maximum. Source peak must cover the average demand. For a resistive load keep I = Vout/R at the same voltage and check the LDO loss vertex at Vin/2 if in range.

Treat PCB and JEDEC-based derating factors in the engine as project assumptions requiring board validation. For ΨJT, retain the report reference, ambient, measured top temperature, dissipated chip power and coefficient. Verify the actual board, workload and mode. A single observation cannot establish coverage of another ambient, mode or interval. When coverage is missing, require an applicable model or further measurements.

## 3. Power Sequencing & Protection Review

1. **Sequencing dependencies:** Check MCU/FPGA core (`1.0 V`/`1.2 V`/`1.8 V`) vs I/O (`3.3 V`) power-up/down order, `PG` -> `EN` daisy-chains, and back-feeding via ESD clamp diodes when one rail is unpowered.
2. **Inrush & hot-plug transients:** Account for input bulk capacitance on USB-C, 24 V buses, and hot-swapped packs; flag uncontrolled voltage overshoot (MLCC ringing) or source OC trips.
3. **Sleep & leakage paths:** Include voltage dividers, pull-ups across rails, load switches, and charger reverse leakage when auditing µA-level battery budgets.

## 4. Resolving `PWR-001..PWR-036` Diagnostics

- **Rail overload or insufficient design margin:** Split high-current loads, upgrade regulator stage, or revise worst-case duty cycle with explicit evidence.
- **LDO dropout or thermal violations:** The engine evaluates dropout at worst case, `Vin_min - Vout_max` (output tolerance is a physical range, also propagated to chained rails), against the declared dropout at the operating current — a nominally sufficient margin can still fail PWR-005. Switch to Buck pre-regulation or lower the worst-case drop before the final LDO cleanup stage.
- **Missing mode coverage / disconnected loads:** Ensure every active hardware block in `get_architecture_overview` maps to a power load or explicitly declared unpowered passive role.
- **Traceability:** Link critical rails and thermal limits to corresponding `REQ-*` items via `mutate_project` (`"create_relation"`) or `create_proposal`.

## 5. Physical analysis

Check assumptions against independent equations and the actual component data. For a resistive load through a fixed-efficiency buck, verify maximum input current using `Vout_max² / (R × efficiency × Vin_min)`. Treat input sources as independent unless correlation is proven. The engine limits peak evaluations to 256 corner and ramp combinations per mode. If the limit is exceeded, the envelope remains unresolved.

Account for concurrent linear ramps using `C × ΔV / riseS`. Supply absolute `enableS` offsets in seconds. Unscheduled ramps may coincide. Peak source current includes the routed startup demand atop the active peak load. Average draw excludes one-time ramp energy. The screening model does not predict a nonlinear soft-start waveform.

Use the effective internal resistance for the specified battery pulse. The engine solves loaded average and peak voltage separately at each state of charge, with immediate cutoff at the declared lower limit. An initial cutoff or protection trip fails the analysis. A later normal voltage cutoff determines usable life. Supply `pulseWidthS` when `maxPulseWidthS` specifies a duration limit at the applicable pulse current. These fields do not model a protection timer or cell relaxation. Use measured transients when those dynamics matter.

Use the optional `model` of each power entity. Supply measured or specified SI quantities. Record the reference, revision and operating conditions under `parameterEvidence`. The project operating temperature, measurement point, condition and applicable mode must agree with the requirement. Explicitly set zero tolerance only for idealized test cases.

- PWR-025 through PWR-029 cover supply envelopes, state (including steady-state ESD back-powering when `power_rail.model.reverseA > 0` in disabled modes — emitting a `PWR-026` MDR if bleed resistance or POR/safe voltage is missing), conversion, thermal networks (JEDEC `jesd51_3_1s` vs `jesd51_7_2s2p`, `pcbCopperProfile: "compact_pcb"`, and lab `power_verification.labThermal` via $\Psi_{JT}$), and battery discharge (`internalResistanceOhm`, `cutoffV`, or ascending SOC `discharge.curve`). The solver integrates a repeating duty profile. The scalar capacity estimate alone cannot substantiate autonomy with switching loads. Use `power_load.model.exclusiveGroup` to declare mutually exclusive loads even across sibling rails.
- PWR-030 through PWR-035 cover startup, brownout, sequence, shutdown, CCM sizing and transfer. Use `event` for effective capacitance, timing and ESR/ESL. Use `pulse.network` only for a characterized Foster network with a periodic rectangular load. Use `stage` for buck or boost CCM sizing. Limits on output capacitance are a screening check and do not demonstrate loop stability.
- A mode path references a root rail and secondary source. Priority selects that source for the mode. ORing selects the higher available input. Supplement uses the primary up to its documented limit and the secondary for any deficit. Model reverse blocking and hold-up explicitly.
- PWR-036 indicates insufficient supporting evidence. Retrieve `get_power_budget` at full detail. Check `analyses`, quality, missing inputs and assumptions before reporting compliance. An unknown result leaves the affected verification open.
