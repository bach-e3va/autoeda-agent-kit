---
name: autoeda-pin-assignment
description: >-
  Investigate IC pin capabilities from official manufacturer datasheets, define
  physical component instances and signals, generate and validate pin matrices
  (PIN-001..PIN-026, pin-rules-2.3.0), and run 3-way KiCad/EasyEDA CAD sync via AutoEDA MCP.
license: MIT
compatibility: AutoEDA MCP >= 2.0.0 (Streamable HTTP + OAuth 2.1).
metadata:
  author: AutoEDA
  version: "1.4.0"
---

# AutoEDA Pin Assignment & Validation

Design, verify, and synchronize IC pin assignments with deterministic engineering validation (`PIN-001..PIN-026`, `pin-rules-2.3.0`), documentary provenance, and CAD-agnostic interchange.

## 1. Mandatory Startup Sequence

1. Call `list_projects` and `agent_permissions` to verify project scope and effective permission (`read`, `propose`, or `edit`).
2. Load current pinout engineering state with `get_pinout_context` (defaults to `detail: "summary"`; pass `instanceId` or `detail: "full"`, or call `evaluate_pin_matrix` / `get_entity`, when inspecting full pin tables).
3. Inspect linked requirements (`list_entities` with `type: "requirement"`), architecture buses/connections (`get_architecture_overview`), power domains (`get_power_budget`), and traceability (`list_relations`) before proposing any pin assignment.

## 2. Core 8-Step Workflow

1. **Identify Required Signals:** Derive required logical signals from Architecture connections/buses (`interfaceId`) and linked requirements; model each signal cleanly (`kind: "signal"`) with an `electricalClass` (`digital`, `open_drain`, `clock`, `analog`, `differential`, `reset`, `power`), never as free text. Auto-generated `SIG-NNN` codes are allocated atomically per project (UPSERT sequence), so concurrent creations never collide; batch them in **one** `create_proposal` (`changes[]`) only when the change should be reviewed together.
2. **Verify Physical Instances:** Distinguish catalog parts (`component`) from physical board instances (`kind: "component_instance"`, e.g. `U1`, `U2`) linked to their blocks.
3. **Collect Verifiable Technical Evidence:** Reuse verified profiles from the shared catalog (`list_pin_profile_library`; if the library returns empty in a fresh workspace, build a datasheet-backed `pin_profile` directly or import vendor files via `import_vendor_pin_profile` for STM32CubeMX XML or Zephyr `*-pinctrl.dtsi`). Record provenance with explicit `verificationState` (`"unverified" | "extracted_unverified" | "cross_checked" | "human_verified"` — agents must use `"extracted_unverified"` or `"cross_checked"`, never `"human_verified"` or `confirmed: true` on `assumption`). Declare flexible routing as data: list routable protocols in `gpioMatrixProtocols` and mark only datasheet-verified pins with `matrixCapable: true`; never infer matrix capability from the manufacturer name. Encode every limitation as a `restrictions[]` entry with `enforcement: "hard_forbid" | "require_waiver" | "advisory"` and a `condition`, and model binding system-level pin rules (`PIN-015`) in `system_definition.constraints[]` (`targetComponentId`, `targetInstanceId`, `forbiddenPins`, `requiredPins`). See [Pin Validation & Provenance Guide](references/pin-validation-and-provenance.md).
4. **Generate Candidates & Compare Alternatives:** Run `propose_pin_assignments` to evaluate compatible pins, skip `hard_forbid` restrictions, avoid internal-resource collisions (`resourceKey` / `exclusivity`), and rank secondary criteria (boot/debug preservation, interface grouping). Pins marked `matrixCapable` are offered only for protocols declared in `gpioMatrixProtocols` and always score below a native alternate function, so fast buses keep their IO_MUX function. When swapping a component group's main IC, run `preview_component_replacement_impact` first to check drop-in vs remapping/breaking impact plus `bomDeltaUsd`. Ensure the target `component` stays `seleccionado` (unless `dnp: true`) so `XMOD-PIN-BOM` and `COMP-PKG-MISMATCH` pass.
5. **Propose Matrix Updates:** Create or update `pin_profile`, `component_instance`, `signal`, and `pin_matrix` entities via `create_proposal` (`dryRun: true` pre-check supported; chain a `component`, `component_instance`, `pin_profile`, and `pin_matrix` in one proposal using `tempId` / `$<tempId>` — the backend topologically orders dependencies automatically) or via `create_entity` / `patch_entity` when explicitly granted `edit`. In `pin_matrix.assignments[]`, always use exact enums:
   - `usage`: `"signal"` | `"power"` | `"ground"` | `"reserved"` | `"unused"`
   - `origin`: `"agent_proposed"` | `"manual"` | `"cad_imported"` (note: `"agent_proposed"`, never `"agent_proposal"`)
   - `confirmationStatus`: `"proposed"` | `"confirmed"`
   - `resourceKey`: optional explicit internal channel (e.g. `"LEDC:CH0"`) for matrix-routed functions.
   - `selectedFunction`: exact alternate function name from `pin_profile`, or the pin `originalName` when a `matrixCapable` pin routes the signal through the flexible matrix.
   - `manualOverride: true` + `justification` (≥ 10 characters) are mandatory to accept a `require_waiver` restriction; `hard_forbid` never accepts an override.
6. **Run Deterministic Validation:** Always execute `evaluate_pin_matrix` after changes and inspect every `PIN-001..PIN-026` finding (`validated`, `conditional`, `blocked`, `unverified`) under the `pin-rules-2.3.0` engine (`reserved` pins skip unlinked `PIN-005`/`PIN-012` checks cleanly when intentionally reserved; `IO`/`GPIO` signals map cleanly to `CTRL`/`DIAG` or directional matrix GPIOs; `ADC*` domain checks ignore `TOUCH`/`DAC`/`XTAL`).
7. **CAD Export & 3-Way Import:** Use `export_cad_pinout` (`kicad` or `easyeda`, optional `revisionId`, `recordSyncState: false` by default for non-destructive agent inspection), `get_cad_sync_status`, and `import_cad_pinout_diff` to detect external CAD modifications, run 3-way diff + passive component presence audit (`CAD-PASSIVE-001..004` for I2C pull-ups, decoupling capacitors, crystal load caps, and reset/strapping resistors) + revalidation, and submit a proposal for human approval.
8. **Human Governance:** Leave comments (`add_comment`) summarizing evidence and open risks; suggest follow-up review tasks with `suggest_task`.

## 3. Hard Boundaries

- Never claim a pin or matrix is `validated` without executing `evaluate_pin_matrix` against verifiable documentation (`manufacturer_datasheet`, `vendor_xml`, or `standard`).
- Never mark a `vendor_xml`/`footprint_ipc` mapping with `verified: true` without a datasheet check, and never present an `assumption` as verified evidence.
- Never approve proposals or immutable pin matrix revisions (exclusively human via UI/REST).
- Never self-assign tasks (`suggest_task` only).


## MCP 1.8 solver diagnostics

USART peripherals support UART signals and documented timer PWM functions support PWM. Peripheral coherence is scoped by interface and protocol family. Inspect `solver.statesVisited`, `stateLimit`, and `termination`: `budget_exhausted` does not prove infeasibility. Validation notes identify the physical instance that lacks assignments or CAD synchronization.

## MCP 2 response and engineering contract

Requires AutoEDA MCP >= 2.0.0. Read the MCP 2 contract update in the reference linked above for compact defaults, evidence expansion, scoped hashes and human governance.
