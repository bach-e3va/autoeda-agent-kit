# Pin Validation, Provenance & CAD Sync Reference

## 1. Documentary Provenance Rules

When building a `pin_profile` (`type: "pinout"`, `kind: "pin_profile"`), record verifiable metadata in `provenance`:
- `sourceKind`: prefer `manufacturer_datasheet`, `vendor_xml` (use `import_vendor_pin_profile` for STM32CubeMX XML / Zephyr `*-pinctrl.dtsi`), or `standard`.
- When evaluating a replacement IC from a component group's alternatives, run `preview_component_replacement_impact` (`read`) before updating the group so remapping and breaking pin changes are explicit.
- Required fields for documentary sources: `documentTitle` or `referenceUrl`, plus `manufacturer`, `mpn`, `package`, `revision`, and `sectionOrTable`.
- If only EasyEDA web data is available, set `sourceKind: "easyeda_unverified"` and `completeness: "unverified"`.
- If a pin capability or electrical rating is unknown, use `electricalType: "unknown"` and `completeness: "partial"` so `evaluate_pin_matrix` keeps the result `conditional` or `unverified`.

## 2. Pin-to-Pad Mapping Evidence

Never assume pin numbers equal pad numbers universally (BGA, QFN exposed thermal pads, multi-pad power pins). Use `pinPadMappings[]`:
- `cardinality`: `1:1`, `1:N` (e.g. `VSS` -> `['23', '49']`), `N:1`, `no_pad`, or `pad_only`.
- `method`: `datasheet_table`, `vendor_package_file`, `kicad_symbol_footprint`, `manual_verified`, or `easyeda_numeric_match`.
- `easyeda_numeric_match` and `unverified` must always set `verified: false` (enforced by Zod schema and `PIN-013`).

## 3. Interpreting Deterministic Validation (`evaluate_pin_matrix`)

The engine outputs four states:
- `validated`: all applicable rules (`PIN-001..PIN-018`) pass with documentary evidence, verified pin-pad mapping, and human confirmation.
- `conditional`: no hard conflict, but missing datasheet completeness, unverified pin-pad match, unconfirmed manual/CAD edit, or pending requirement/decision.
- `blocked`: hard incompatibility (missing pin, unsupported AF, peripheral mux collision, boot strapping/PSRAM/Flash conflict, voltage mismatch, output contention, or retired component). Cannot be approved.
- `unverified`: missing technical profile or critical electrical specs.

## 4. Bidirectional CAD Sync (KiCad 9 & EasyEDA Pro)

1. Export from an approved revision with `export_cad_pinout` (`kicad` produces `kicadsexpr` `.net` with `AutoEDA_InstanceId` & `AutoEDA_Hash`; `easyeda` produces `.enet` JSON + `eda.*` script).
2. Inspect sync pointers with `get_cad_sync_status`.
3. Import external schematic changes using `import_cad_pinout_diff`:
   - Repeats of identical CAD netlists are idempotent (`idempotent: true`).
   - External CAD changes trigger 3-way diff + `evaluate_pin_matrix` revalidation and create a pending `create_proposal` change set for human review without overwriting approved revisions.
