# Power Budget & Rail Verification Methodology

> Use this methodology alongside `get_power_budget` to eliminate hidden power bottlenecks before schematic capture.

## 1. Worst-Case vs Typical Engineering Checkpoints

| Parameter | What to Model | Why Typical Values Fail |
|---|---|---|
| **Input source `Vin_min` / `Vin_max`** | Cutoff battery (`3.0 V` Li-Ion), cable IR drop, industrial brownout (`18 V`), automotive crank (`5 V`) | Dropout on LDOs or maximum duty-cycle saturation on Buck stages |
| **Conversion efficiency** | Light-load efficiency in sleep (PFM vs PWM, `Iq`), heavy-load efficiency at `Tamb_max` | Peak 95% curves hide `mA` quiescent losses or inductor DCR heating |
| **Load current profiles** | Continuous RMS vs millisecond TX/motor spikes (`I_peak`) | Current-limit foldback or rail droop causes MCU brownout resets |
| **Thermal dissipation** | `P_diss = (Vin - Vout) * Iout` (LDO) or `P_out * (1/eta - 1)` (SMPS) | Exceeds package `R_thetaJA * (Tj_max - Tamb_max)` in sealed enclosures |

## 2. Power Sequencing & Protection Review

1. **Sequencing dependencies:** Check MCU/FPGA core (`1.0 V`/`1.2 V`/`1.8 V`) vs I/O (`3.3 V`) power-up/down order, `PG` -> `EN` daisy-chains, and back-feeding via ESD clamp diodes when one rail is unpowered.
2. **Inrush & hot-plug transients:** Account for input bulk capacitance on USB-C, 24 V buses, and hot-swapped packs; flag uncontrolled voltage overshoot (MLCC ringing) or source OC trips.
3. **Sleep & leakage paths:** Include voltage dividers, pull-ups across rails, load switches, and charger reverse leakage when auditing µA-level battery budgets.

## 3. Resolving `PWR-001..PWR-024` Diagnostics

- **Rail overload / insufficient headroom (< 20-30%):** Split high-current loads, upgrade regulator stage, or revise worst-case duty cycle with explicit evidence.
- **LDO dropout or thermal violations:** The engine evaluates dropout at worst case, `Vin_min - Vout_max` (output tolerance is a physical range, also propagated to chained rails), against the declared dropout at the operating current — a nominally sufficient margin can still fail PWR-005. Switch to Buck pre-regulation or lower the worst-case drop before the final LDO cleanup stage.
- **Missing mode coverage / disconnected loads:** Ensure every active hardware block in `get_architecture_overview` maps to a power load or explicitly declared unpowered passive role.
- **Traceability:** Link critical rails and thermal limits to corresponding `REQ-*` items via `mutate_project` (`"create_relation"`) or `create_proposal`.
