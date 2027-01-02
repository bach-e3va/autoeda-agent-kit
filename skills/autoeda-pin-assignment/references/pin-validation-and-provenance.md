# Pin Validation, Provenance & CAD Sync Reference

## 1. Documentary Provenance Rules

When building a `pin_profile` (`type: "pinout"`, `kind: "pin_profile"`), record verifiable metadata in `provenance`:
- `sourceKind`: prefer `manufacturer_datasheet`, `vendor_xml` (use `parse_vendor_pin_profile` to preview or `import_vendor_pin_profile` to propose STM32CubeMX XML / Zephyr `*-pinctrl.dtsi`), or `standard`.
- When evaluating a replacement IC from a component group's alternatives, run `analyze_impact` (`kind: "replacement"`) before updating the group so remapping and breaking pin changes are explicit.
- Required fields for documentary sources: `documentTitle` or `referenceUrl`, plus `manufacturer`, `mpn`, `package`, `revision`, and `sectionOrTable`.
- If only EasyEDA web data is available, set `sourceKind: "easyeda_unverified"` and `completeness: "unverified"`.
- If a pin capability or electrical rating is unknown, leave the electrical ratings and the alternate function undocumented and set `completeness: "partial"` so `compute_pinout` (`operation: "evaluate"`) keeps the result `conditional` or `unverified`. `electricalType` is always a documented concrete value.

## 2. Pin-to-Pad Mapping Evidence

Never assume pin numbers equal pad numbers universally (BGA, QFN exposed thermal pads, multi-pad power pins). Use `pinPadMappings[]`:
- `cardinality`: `1:1`, `1:N` (e.g. `VSS` -> `['23', '49']`), `N:1`, `no_pad`, or `pad_only`.
- `method`: `datasheet_table`, `manual_verified`, `vendor_xml`, or `footprint_ipc`.
- A mapping only counts as evidence when `verified: true`; `PIN-013` keeps the row `conditional` otherwise.
- Flexible routing is data, never a manufacturer heuristic: declare the routable protocols in `gpioMatrixProtocols` and mark the datasheet-verified pins with `matrixCapable: true`. `compute_pinout` (`operation: "propose"`) then scores that pin below a native alternate function and lets you reserve an explicit channel with `resourceKey` (for example `"LEDC:CH0"`).
- Model internal limitations with `restrictions[]`: `kind` (`power_only`, `internal_memory_reserved`, `boot_strapping`, `debug_interface`, `analog_wifi_conflict`, `voltage_domain`, `other`), `enforcement` (`hard_forbid` never accepts an override, `require_waiver` needs `manualOverride: true` plus a justification of at least 10 characters, `advisory` never blocks) and a human-readable `condition`.
- Agents create assignments with `origin: "agent_proposed"` and `confirmationStatus: "proposed"`; unchanged human decisions may be preserved. `manual` and `cad_imported` are not agent self-confirmation mechanisms. The stored `origin` enum is `"agent_proposed"`, `"manual"` or `"cad_imported"`, `confirmationStatus` must be `"proposed"` or `"confirmed"`, and `usage` must be `"signal"`, `"power"`, `"ground"`, `"reserved"` or `"unused"`.

## 3. Interpreting Deterministic Validation (`compute_pinout` `evaluate`)

The engine outputs five states:
- `validated`: all applicable rules (`PIN-001..PIN-026`) pass with documentary evidence, verified pin-pad mapping, and human confirmation.
- `conditional`: no hard conflict, but missing datasheet completeness, unverified pin-pad match, unconfirmed manual/CAD edit, or pending requirement/decision.
- `blocked`: hard incompatibility (missing pin, unsupported AF, exclusive internal resource collision, `hard_forbid` restriction, electrical class mismatch, multi-driver net conflict, voltage mismatch, or retired component). Cannot be approved.
- `data_required`: missing guaranteed electrical limits or evidence; inspect the structured MissingDataRequest.
- `unverified`: missing technical profile or omitted assignment.

## 4. Bidirectional CAD Sync (KiCad 9 & EasyEDA Pro)

1. Export from an approved revision with `export_cad` (`scope: "pinout"`, `kicad` produces `kicadsexpr` `.net` with `AutoEDA_InstanceId` & `AutoEDA_Hash`; `easyeda` produces `.enet` JSON + `eda.*` script). Record sync checkpoints explicitly via `record_cad_sync` (`scope: "pinout"`).
2. Inspect sync pointers with `get_sync_status` (`instanceId`).
3. Preview external schematic diffs with `preview_cad_diff` (`scope: "pinout"`) or import them using `import_cad_diff` (`scope: "pinout"`):
   - Repeats of identical CAD netlists are idempotent (`idempotent: true`).
   - In `3-way` mode compare the current matrix and external data against the synchronized revision identified by `diff.baseRevisionId`.
   - In `2-way_fallback` the current matrix substitutes for the missing base. A clean diff cannot rule out concurrent local edits. Prefer individual review. Only a human may confirm `accept_all` with `allowTwoWayFallback: true` at resolution time. Never supply that flag to preview or import tools.

## MCP v3 contract update

Use summary pages and opt-in findings/rows in `get_pinout_context` and `compute_pinout` (`operation: "evaluate"`). PIN-025 checks complementary differential pairs; PIN-026 explains stale dependencies. PIN-022..024 retain ADC responsibilities. Documentary verification is per pin; omitted pins are unverified. `submit_technical_evidence` (`pinNumber`) updates only that pin citation and consumers, never grants human verification, and rejects inferred engineering limits. Inspect `revalidation.status` after a committed evidence write before retrying. CSP diagnostics (`compute_pinout` `operation: "propose"`) distinguish solution/infeasible/budget_exhausted and share UART/USART and documented timer/PWM semantics with evaluation. Cascade (`analyze_impact` `kind: "cascade"`) follows exact signal pins and immediate peers, not parent-component siblings. `list_pin_profile_library` merges/deduplicates before paging and returns real hashes; imported references require human pins/pads review. Historical TCAN1043A/MAX17048/AMS1117 copies are not silently corrected. `export_cad` defaults to `outputMode: "summary"`; request `artifact`/`exchange` explicitly and never creates sync logs/states. `preview_cad_diff` never writes. Discarded/retired/obsolete/EOL parts are excluded from export and research.

## Electrical evidence for pin-rules-2.5.0

- Resolve both digital states from guaranteed VOH/VOL and VIH/VIL under the actual load, supply and temperature. A 5 V input rating gives no low-voltage guarantee. Document the minimum low level separately with `volMinV` when specified.
- Set `loadCurrentMa` to the total simultaneous worst-case net load including leakage. Use `currentGroups[]` in the profile for documented bank and device limits, including overlapping sets. Each group has `name`, `pinNumbers`, `direction` (source, sink or combined), `maxTotalMa` and `reference`. Preserve per-pin limits. Do not derive an operating guarantee from an absolute maximum.
- Check each power state for off-domain injection, reset straps, debug use and isolation against the exact part and package. Inspect manufacturer's errata. Verify divided voltage and settling at the ADC input. A buffer label alone cannot establish output impedance.
- On a sequential SAR, require acquisition to meet settling and leave time for conversion. At 1 MS/s a 1 µs acquisition already consumes the entire period. For a uniform scan divide the per-channel period by ceil(channels / parallel converters). Check acquisition + conversion + switching against that slot, then confirm aggregate throughput. Verify pipelined or interleaved modes separately. A maximum rated sample rate alone does not establish the requested rate.
- Compare independent calculations against the engine, including counterexamples outside this guide. Re-evaluate the entire matrix after selecting an alternative. Review `penalties` for signals requiring reassignment.

- Cite each active pin or its verified mapping with a matching manufacturer, MPN, package, document, revision and table. Keep incomplete extracts partial.
- A shared N:1 pad must resolve to one conductor. For generic open-drain nets include all fitted branches, including physical rail resistors missing from conditioning. Mark an unpopulated instance explicitly with roleInProject set to DNP.
- Check that acquisition plus conversion fits the requested SAR period and substantiate internal scaling above Vref. Missing roles can require more evidence even on a complete profile.
