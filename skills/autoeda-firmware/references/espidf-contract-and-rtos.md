# ESP-IDF Contract, Hardware Macros & RTOS Governance Reference

> Use this reference alongside `get_firmware_context`, `export_firmware_contract`, `import_espidf_artifact`, and `record_firmware_build_run`.

## 1. Deterministic HW-FW Contract (`export_firmware_contract`)

When `hardwareContract.interfaceContractV2` is present, inspect its global status and per-interface findings. The v2 JSON and bus header contain parameters only after every selected interface validates and the Pinout revisions are current. Resolve evidence requests before exporting. Bridge protects tracked local changes and reads the v2 baseline when collecting a snapshot.

AutoEDA synthesizes the hardware-to-firmware interface from verified Pinout, Power, and Architecture models:

- **MCU-only target selection (`mcus[]`):** Only actual programmable controller instances (MCU/SoC/FPGA) appear in `mcus[]`; LDOs, FETs, transceivers, crystals, and sensors are excluded cleanly even when linked to component instances.
- **C header macro safety (`include/autoeda_board_pins.h`):**
  - Differential and active polarity symbols sanitize cleanly (`+` -> `_P`, trailing `-` -> `_N`) so signal names like `CAN_D+` / `CAN_D-` never collide on `AUTOEDA_PIN_CAN_D_`.
  - When collisions remain between two signal names on different nets, net-qualified naming prevents duplicate C `#define` tokens.
- **Draft safety flag (`isDraft`):**
  - If an MCU pin matrix is not yet in an approved revision (`approved`), the exported header injects `#define AUTOEDA_HW_IS_DRAFT 1` and a compile-time `#warning` noting draft status so unapproved pinmaps never ship silently to production builds.

## 2. Deterministic Firmware Rules (`FW-001..FW-016`)

| Rule Group | Scope Checked by AutoEDA | Common Fixes |
|---|---|---|
| `FW-001..FW-006` | Component taxonomy (`application`..`driver`), hardware bindings (`signalIds`, `instanceId`, `componentId`), interface contracts, and orphaned modules | Bind drivers via `hardwareBindings` to existing Pinout signals/instances rather than raw GPIO numbers |
| `FW-007..FW-012` | RTOS task definitions (`executionKind`, priority bounds, period/WCET/stack margins), shared-resource mutexes, and ISR safety | Declare `periodMs`, `wcetMs`, `stackBytes`, shared primitives, and avoid blocking calls from `isr` contexts |
| `FW-013..FW-016` | Hierarchical FSM completeness (`initialState`, unreachable/dead-end states, `error`/`recovery` paths), ESP-IDF component dependency integrity, and `fw_test_case` requirement traceability | Add recovery transitions and link `fw_test_case` entities via `verifies` relations |
| `XMOD-012..XMOD-016` | Cross-module parity between Pinout revisions, Power operating modes, Firmware `sdkconfig`/GPIO bindings, and Verification status | Run `notify_revalidation` (`target: "firmware_integration"`) and inspect `get_sync_status` after Pinout or Power changes |

## 3. ESP-IDF Artifact Import & Build Evidence

1. **Parsing manifests and config (`parse_espidf_artifact`, `import_espidf_artifact`):**
   - `parse_espidf_artifact` (`COMPUTE`) parses `CMakeLists.txt`, `idf_component.yml`, and `sdkconfig` into structured `fw_component` previews without DB writes.
   - `import_espidf_artifact` (`WRITE`) creates a human proposal so hardware-derived drift and queue diffs go through human review and `sync_diff_sets` (`get_sync_status`).
2. **External build/test logging (`record_firmware_build_run`):**
   - Records toolchain version, commit SHA, target chip, warnings/errors, memory footprint (IRAM/DRAM/Flash), and test summary from real local or CI `idf.py` runs.
   - **Hard Governance Rule:** Recording a build run NEVER grants an agent permission to set `fw_test_case.status` to `passed` or `waived`, nor to populate `verifiedBy`. Human verification review is mandatory.

## MCP 2 contract update

`export_firmware_contract` defaults to scope:mcu_active with includeArtifacts:false and includeJsonText:false. Request artifacts explicitly and specify targetInstanceId when more than one MCU exists. The baseline hash covers the complete hardware contract, electrical evidence and revision IDs; filters and generated timestamps do not change it. `contractHash` identifies the requested projection separately. Macros omit power/ground/unused pins; GPIOs require a documented function or unchanged human-confirmed manual mapping. Names are not GPIO evidence. Multiple MCU instances are classified consistently and artifact generation uses an explicit target or namespaced legacy output. Firmware freshness remains global when a caller filters Pinout. Build records, passed tests and approvals remain externally/human governed.

A revision ID alone does not approve an MCU. The latest human revision must belong to that instance and match its current canonical matrix hash; changed mappings remain draft until a human approves a new revision.
