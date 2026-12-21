# Requirement Writing Guide

Use ISO/IEC/IEEE 29148 and INCOSE practices as methodological references (without claiming automatic standards certification).

## Three Orthogonal Dimensions

Never collapse these into a single free-text category:

1. **`level`**
   - `stakeholder_need`: Stakeholder or operational need (why the product exists / StRS input).
   - `stakeholder_requirement`: Formalized stakeholder requirement validated with users/customers.
   - `system`: Product-level verifiable requirement (SyRS core).
   - `subsystem`: Allocated requirement for a specific module, hardware block, or firmware component.
2. **`nature`**
   - `functional`, `performance`, `interface`, `electrical`, `environmental`, `mechanical`, `safety`, `regulatory`, `constraint`.
3. **`discipline`**
   - `system`, `hardware`, `firmware`, `power`, `mechanical`, `rf`, `manufacturing`.

Keep `category` populated with a concise human-readable label (e.g., `Funcionales`, `Eléctricos/electrónicos`, `Mecánicos`, `Software/firmware`, `Ambientales`, `Seguridad`).

## Provenance Rules

Always populate `provenance`:
- `user`: Stated or confirmed directly by the project owner/stakeholder.
- `derived`: Derived by engineering analysis from a parent need/requirement (put parent code in `reference`).
- `technical_doc`: From a datasheet, app note, or schematic (`reference` required).
- `standard`: From a normative document (`reference` required, plus `issuer`/`section` when known).
- `assumption`: Provisional engineering assumption (`confirmed` must NOT be `true`). Convert to `user`/`derived`/`technical_doc`/`standard` once confirmed.

## Quantitative `specs[]` (Multi-Condition Support)

When a requirement imposes one or more numerical bounds (e.g. operating temperature, storage temperature, charging thermal window), store each independent condition in `specs[]` (`{ id, label, condition, quantity, unit, operator, limit|min|max, target }`) rather than conflating distinct conditions in a single `spec`:
- Canonical quantities/units: `duration` (`h`), `current` (`A`), `power` (`W`), `voltage` (`V`), `temperature` (`C`), `frequency` (`Hz`), `mass` (`g`), `length` (`mm`), `time` (`s`), `cost` (`USD`), `rf_power` (`dBm`), `resistance` (`Ohm`), `humidity` (`%RH`), `resolution` (`bit`), `data_rate` (`bps`).
- Operators: `lt` (<), `lte` (<=), `gt` (>), `gte` (>=), or `range` (closed `min` + `max`), plus optional `target`. Equality fails for `lt`/`gt`; no exact `eq` operator for continuous quantities.
- Use only `specs[]` even for a single limit. Each spec has a unique id. Use context.subject, context.point and applicable reference, modeId, direction, aggregation, windowS, ambientC and role to identify the measurand. Labels alone cannot bind a Power mode.

Additional canonical embedded-system quantities (ASCII units):
- Electronics/power: `percentage` (`%`), `capacitance` (`F`), `inductance` (`H`), `energy` (`J`), `battery_capacity` (`Ah`), `apparent_power` (`VA`), `thermal_resistance` (`K/W`), `temperature_delta` (`K`), `storage_capacity` (`B`), `cycle_count` (`cycles`).
- Sensors/mechatronics/displays: `angle` (`deg`), `angular_velocity` (`rad/s`), `velocity` (`m/s`), `acceleration` (`m/s2`), `force` (`N`), `torque` (`Nm`), `pressure` (`Pa`), `luminance` (`cd/m2`).
- RF/acoustics: `logarithmic_ratio` (`dB`), `antenna_gain` (`dBi`), `sound_pressure_level` (`dB_SPL`), `sound_pressure_level_a` (`dBA`).

Write canonical units in persisted specs; normalize SI/IEC prefixes before submitting (220 nF -> 2.2e-7 F; 8 MiB -> 8388608 B). Imperial units are unsupported. Absolute temperature uses C (K -> C is affine); temperature differences use K (linear). Never convert generic dB into percentages or linear ratios; only referenced dBm/W conversion is supported. Percentage/dB intervals require an explicitly matching metric label and condition/context.

Use `mandatory` for obligations and `preference` for advisory objectives. A partial measurement or missing rating leaves coverage incomplete. Keep the uncertainty of each measurement separate from tolerance and design margin.
