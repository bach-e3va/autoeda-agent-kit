# Requirement Writing Guide

Use ISO/IEC/IEEE 29148 and INCOSE practices as methodological references (without claiming automatic standards certification).

## Three Orthogonal Dimensions

Never collapse these into a single free-text category:

1. **`level`**
   - `user_need`: Stakeholder or operational need (why the product exists).
   - `system`: Product-level verifiable requirement.
   - `subsystem`: Allocated requirement for a specific module or block.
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

## Quantitative `spec`

When a requirement imposes a numerical bound, use `spec` with canonical units:
- `duration` (`h`), `current` (`A`), `power` (`W`), `voltage` (`V`), `temperature` (`C`), `frequency` (`Hz`), `mass` (`g`), `length` (`mm`), `time` (`s`), `cost` (`USD`), `rf_power` (`dBm`), `resistance` (`Ohm`), `humidity` (`%RH`).
- Operators: `lte`, `gte`, or `range` (`min` + `max`), plus optional `target`.
