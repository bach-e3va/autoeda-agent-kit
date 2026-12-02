---
name: autoeda-pin-assignment
description: >-
  Investigate IC pin capabilities from official manufacturer datasheets, define
  physical component instances and signals, generate and validate pin matrices
  (PIN-001..PIN-018, pin-rules-2.0.0), and run 3-way KiCad/EasyEDA CAD sync via AutoEDA MCP.
license: MIT
compatibility: AutoEDA MCP >= 0.7.0 (Streamable HTTP + OAuth 2.1).
metadata:
  author: AutoEDA
  version: "1.0.2"
---

# AutoEDA Pin Assignment & Validation

Design, verify, and synchronize IC pin assignments with deterministic engineering validation (`PIN-001..PIN-018`), documentary provenance, and CAD-agnostic interchange.

## 1. Mandatory Startup Sequence

1. Call `list_projects` and `agent_permissions` to verify project scope and effective permission (`read`, `propose`, or `edit`).
2. Load current pinout engineering state with `get_pinout_context`.
3. Inspect linked requirements (`list_entities` with `type: "requirement"`), architecture buses/connections (`get_architecture_overview`), power domains (`get_power_budget`), and traceability (`list_relations`) before proposing any pin assignment.

## 2. Core 8-Step Workflow

1. **Identify Required Signals:** Derive required logical signals from Architecture connections/buses (`interfaceId`) and linked requirements; model each signal cleanly (`kind: "signal"`) with an `electricalClass` (`digital`, `open_drain`, `clock`, `analog`, `differential`, `reset`, `power`), never as free text. Auto-generated `SIG-NNN` codes are allocated atomically per project (UPSERT sequence), so concurrent creations never collide; batch them in **one** `create_proposal` (`changes[]`) only when the change should be reviewed together.
2. **Verify Physical Instances:** Distinguish catalog parts (`component`) from physical board instances (`kind: "component_instance"`, e.g. `U1`, `U2`) linked to their blocks.
3. **Collect Verifiable Technical Evidence:** Obtain official manufacturer datasheet / vendor XML (`import_vendor_pin_profile` for STM32CubeMX XML or Zephyr `*-pinctrl.dtsi`) pin tables, alternate functions, voltage domains, strapping/boot constraints, internal-memory reservations, and verified pin-pad mappings (`kind: "pin_profile"`). Declare flexible routing as data: list routable protocols in `gpioMatrixProtocols` and mark only datasheet-verified pins with `matrixCapable: true`; never infer matrix capability from the manufacturer name. Encode every limitation as a `restrictions[]` entry with `enforcement: "hard_forbid" | "require_waiver" | "advisory"` and a `condition`. See [Pin Validation & Provenance Guide](references/pin-validation-and-provenance.md).
4. **Generate Candidates & Compare Alternatives:** Run `propose_pin_assignments` to evaluate compatible pins, skip `hard_forbid` restrictions, avoid internal-resource collisions (`resourceKey` / `exclusivity`), and rank secondary criteria (boot/debug preservation, interface grouping). Pins marked `matrixCapable` are offered only for protocols declared in `gpioMatrixProtocols` and always score below a native alternate function, so fast buses keep their IO_MUX function. When swapping a component group's main IC, run `preview_component_replacement_impact` first to check drop-in vs remapping/breaking impact.
5. **Propose Matrix Updates:** Create or update `pin_profile`, `component_instance`, `signal`, and `pin_matrix` entities via `create_proposal` (or `create_entity` / `patch_entity` only when explicitly granted `edit` and requested by the user). In `pin_matrix.assignments[]`, always use exact enums:
   - `usage`: `"signal"` | `"power"` | `"ground"` | `"reserved"` | `"unused"`
   - `origin`: `"agent_proposed"` | `"manual"` | `"cad_imported"` (note: `"agent_proposed"`, never `"agent_proposal"`)
   - `confirmationStatus`: `"proposed"` | `"confirmed"`
   - `resourceKey`: optional explicit internal channel (e.g. `"LEDC:CH0"`) for matrix-routed functions.
   - `selectedFunction`: exact alternate function name from `pin_profile`, or the pin `originalName` when a `matrixCapable` pin routes the signal through the flexible matrix.
   - `manualOverride: true` + `justification` (≥ 10 characters) are mandatory to accept a `require_waiver` restriction; `hard_forbid` never accepts an override.
6. **Run Deterministic Validation:** Always execute `evaluate_pin_matrix` after changes and inspect every `PIN-001..PIN-018` finding (`validated`, `conditional`, `blocked`, `unverified`) under the `pin-rules-2.0.0` engine.
7. **CAD Export & 3-Way Import:** Use `export_cad_pinout` (`kicad` or `easyeda`), `get_cad_sync_status`, and `import_cad_pinout_diff` to detect external CAD modifications, run 3-way diff + revalidation, and submit a proposal for human approval.
8. **Human Governance:** Leave comments (`add_comment`) summarizing evidence and open risks; suggest follow-up review tasks with `suggest_task`.

## 3. Hard Boundaries

- Never claim a pin or matrix is `validated` without executing `evaluate_pin_matrix` against verifiable documentation (`manufacturer_datasheet`, `vendor_xml`, or `standard`).
- Never mark a `vendor_xml`/`footprint_ipc` mapping with `verified: true` without a datasheet check, and never present an `assumption` as verified evidence.
- Never approve proposals or immutable pin matrix revisions (exclusively human via UI/REST).
- Never self-assign tasks (`suggest_task` only).
