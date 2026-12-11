---
name: autoeda-firmware
description: >-
  Model embedded firmware architecture (components, drivers, interfaces, RTOS/bare-metal
  tasks, hierarchical FSMs, and HIL/unit test cases), run FW-001..FW-016 checks,
  export HW-FW contracts, parse ESP-IDF manifests/configs, and record external build runs via AutoEDA MCP.
license: MIT
compatibility: AutoEDA MCP >= 2.0.0 (Streamable HTTP + OAuth 2.1).
metadata:
  author: AutoEDA
  version: "1.4.0"
---

# AutoEDA Embedded Firmware & ESP-IDF Governance

Model embedded software architecture cleanly on top of verified Pinout, Architecture, Power, and Requirements without duplicating GPIO pin maps or generating implicit code.

## 1. Mandatory Startup Sequence

1. Run `list_projects` and `agent_permissions` to verify project authorization (`read`, `propose`, or `edit`).
2. Load current firmware state with `get_firmware_context` (`detail: "summary"` or `"full"`).
3. Read upstream hardware constraints via `get_pinout_context`, `get_power_budget`, `get_architecture_overview`, and `get_fsd_context`.

## 2. Core Workflow

1. **Software Architecture & Drivers (`fw_component`, `fw_interface`):** Separate `application`, `subsystem`, `module`, `service`, `middleware`, `driver`, and `support` components. Always link drivers to `pinout` (`signalIds`, `instanceId`) and `components` (`componentId`) via `hardwareBindings` instead of copying raw GPIO numbers into firmware docs.
2. **Concurrency, Memory & FSM (`fw_task`, `fw_state_machine`):** Declare `executionKind` (`rtos_task`, `isr`, `bare_metal_loop`, `timer_callback`), priorities, periods, WCET, stack budgets, shared resources, synchronization primitives, and deterministic initial/error/recovery states. `stackBytes: 0` is valid for `isr` and `timer_callback`; `rtos_task` requires a positive stack budget.
3. **ESP-IDF Integration (`export_firmware_contract`, `import_espidf_artifact`):** Export the deterministic HW-FW contract (`autoeda-hw-contract.v1.json`, `include/autoeda_board_pins.h` filtering strictly MCU instances, preserving `_P`/`_N` differential macros, and emitting `#warning` when `isDraft: true`, plus Kconfig/sdkconfig fragments) with `export_firmware_contract`. `includeArtifacts` defaults to `true`; set it to `false` to receive only the structured hardware contract. Parse `CMakeLists.txt`, `idf_component.yml`, and `sdkconfig` with `import_espidf_artifact` (`createProposal: true`), inspect diff queues via `list_sync_diffs`, and consult [ESP-IDF Contract & RTOS Reference](references/espidf-contract-and-rtos.md).
4. **Traceability & External Build Evidence (`fw_test_case`, `record_firmware_build_run`):** Link firmware tests (`unit`, `integration`, `hil`, `static_analysis`, `timing`) to firmware requirements and record external CI/ESP-IDF build/test outcomes transparently.
5. **Revalidation (`request_firmware_revalidation`, `validate_project`):** Flag affected integrations and linked requirements whenever Pinout assignments, power modes, or hardware selections change; inspect `FW-001..FW-016` and `XMOD-012..XMOD-016`.

## 3. Hard Boundaries

- AutoEDA is NOT a C/C++ IDE, compiler, or RTOS simulator; never claim recorded build/test results were executed by AutoEDA.
- Never duplicate GPIO pin assignments outside `pinout` or power budgets outside `power`.
- Never set `fw_test_case.status` to `passed` or `waived` or set `verifiedBy` as an agent (human-only approval).
- Never invent MCU peripherals, DMA channels, IRQ numbers, or ESP-IDF `sdkconfig` symbols not observed in documentation or imported files.

## MCP 2 response and engineering contract

Requires AutoEDA MCP >= 2.0.0. Read the MCP 2 contract update in the reference linked above for compact defaults, evidence expansion, scoped hashes and human governance.
