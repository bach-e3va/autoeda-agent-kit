# Pin Validation, Provenance & CAD Sync Reference

## 1. Documentary Provenance Rules

When building a `pin_profile` (`type: "pinout"`, `kind: "pin_profile"`), record verifiable metadata in `provenance`:
- `sourceKind`: prefer `manufacturer_datasheet`, `vendor_xml` (use `import_vendor_pin_profile` for STM32CubeMX XML / Zephyr `*-pinctrl.dtsi`), or `standard`.
- When evaluating a replacement IC from a component group's alternatives, run `preview_component_replacement_impact` (`read`) before updating the group so remapping and breaking pin changes are explicit.
- Required fields for documentary sources: `documentTitle` or `referenceUrl`, plus `manufacturer`, `mpn`, `package`, `revision`, and `sectionOrTable`.
- If only EasyEDA web data is available, set `sourceKind: "easyeda_unverified"` and `completeness: "unverified"`.
- If a pin capability or electrical rating is unknown, leave the electrical ratings and the alternate function undocumented and set `completeness: "partial"` so `evaluate_pin_matrix` keeps the result `conditional` or `unverified`. `electricalType` is always a documented concrete value.

## 2. Pin-to-Pad Mapping Evidence

Never assume pin numbers equal pad numbers universally (BGA, QFN exposed thermal pads, multi-pad power pins). Use `pinPadMappings[]`:
- `cardinality`: `1:1`, `1:N` (e.g. `VSS` -> `['23', '49']`), `N:1`, `no_pad`, or `pad_only`.
- `method`: `datasheet_table`, `manual_verified`, `vendor_xml`, or `footprint_ipc`.
- A mapping only counts as evidence when `verified: true`; `PIN-013` keeps the row `conditional` otherwise.
- Flexible routing is data, never a manufacturer heuristic: declare the routable protocols in `gpioMatrixProtocols` and mark the datasheet-verified pins with `matrixCapable: true`. `propose_pin_assignments` then scores that pin below a native alternate function and lets you reserve an explicit channel with `resourceKey` (for example `"LEDC:CH0"`).
- Model internal limitations with `restrictions[]`: `kind` (`power_only`, `internal_memory_reserved`, `boot_strapping`, `debug_interface`, `analog_wifi_conflict`, `voltage_domain`, `other`), `enforcement` (`hard_forbid` never accepts an override, `require_waiver` needs `manualOverride: true` plus a justification of at least 10 characters, `advisory` never blocks) and a human-readable `condition`.
- When writing `pin_matrix.assignments[]`, `origin` must be `"agent_proposed"`, `"manual"` or `"cad_imported"`, `confirmationStatus` must be `"proposed"` or `"confirmed"`, and `usage` must be `"signal"`, `"power"`, `"ground"`, `"reserved"` or `"unused"`.

## 3. Interpreting Deterministic Validation (`evaluate_pin_matrix`)

The engine outputs four states:
- `validated`: all applicable rules (`PIN-001..PIN-024`) pass with documentary evidence, verified pin-pad mapping, and human confirmation.
- `conditional`: no hard conflict, but missing datasheet completeness, unverified pin-pad match, unconfirmed manual/CAD edit, or pending requirement/decision.
- `blocked`: hard incompatibility (missing pin, unsupported AF, exclusive internal resource collision, `hard_forbid` restriction, electrical class mismatch, multi-driver net conflict, voltage mismatch, or retired component). Cannot be approved.
- `unverified`: missing technical profile or critical electrical specs.

## 4. Bidirectional CAD Sync (KiCad 9 & EasyEDA Pro)

1. Export from an approved revision with `export_cad_pinout` (`kicad` produces `kicadsexpr` `.net` with `AutoEDA_InstanceId` & `AutoEDA_Hash`; `easyeda` produces `.enet` JSON + `eda.*` script).
2. Inspect sync pointers with `get_cad_sync_status`.
3. Import external schematic changes using `import_cad_pinout_diff`:
   - Repeats of identical CAD netlists are idempotent (`idempotent: true`).
   - External CAD changes trigger 3-way diff + `evaluate_pin_matrix` revalidation and create a pending `create_proposal` change set for human review without overwriting approved revisions.
