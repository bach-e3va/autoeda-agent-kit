---
name: autoeda-firmware
description: >-
  Model embedded firmware architecture (components, drivers, interfaces, RTOS/bare-metal
  tasks, hierarchical FSMs, and HIL/unit test cases), run FW-001..FW-017 checks,
  export HW-FW v2 contracts, parse ESP-IDF manifests/configs, and record external build runs via AutoEDA MCP.
license: MIT
compatibility: AutoEDA MCP >= 4.0.0 (Streamable HTTP + OAuth 2.1).
metadata:
  author: AutoEDA
  version: "3.1.0"
---

# AutoEDA Embedded Firmware & ESP-IDF Governance

Model embedded software architecture on top of verified Pinout, Power, and Requirements using `toolset=firmware` and `autoeda-mcp`.

## 1. Context Loading

1. Read `get_firmware_context({ projectId })` (if `MISSING`/`STALE`, call `compute_context({ projectId, module: "firmware" })`).
2. Read upstream hardware constraints via `get_pinout_context`, `get_power_budget`, and `get_requirements_context({ projectId, sections: ["fsd", "domain_requirements"], domain: "firmware" })`.

## 2. Core Workflow

1. **Software Architecture & Drivers (`fw_component`, `fw_interface`):** Separate `application`, `subsystem`, `module`, `service`, `middleware`, `driver`, and `support` components. Link drivers to `pinout` (`signalIds`, `instanceId`) and `components` (`componentId`) via `hardwareBindings` instead of duplicating raw GPIO numbers.
2. **Concurrency, Memory & FSM (`fw_task`, `fw_state_machine`):** Declare `executionKind` (`rtos_task`, `isr`, `bare_metal_loop`, `timer_callback`), priorities, periods, WCET, stack budgets (`0` valid for `isr`/`timer_callback`; positive for `rtos_task`), shared resources, and deterministic initial/error/recovery states.
3. **HW-FW v2 Contract & ESP-IDF (`export_firmware_contract`, `parse_espidf_artifact`, `import_espidf_artifact`):**
   - Call `export_firmware_contract` (HW-FW v2 exclusively; no v1 fallback). Pass `includeArtifacts: true` for `autoeda-hw-contract.v2.json` and `include/autoeda_bus_config.h` (multi-MCU projects require `targetInstanceId`, validated profile, and current approved Pinout revision).
   - For `ANALOG`, `USB`, `USB_PD`, `PWM` and `GPIO_CTRL`, read `computed`, `parameters` and `evidence` from ready `autoeda-hw-contract-v2` interfaces. Resolve missing inputs before generating firmware settings.
   - Report partial ESP-IDF coverage (`FW-017`) separately from GPIO issues (`FW-013`). Missing scan metadata does not establish complete coverage.
   - Preview `CMakeLists.txt`, `idf_component.yml`, and `sdkconfig` without DB writes via `parse_espidf_artifact`; create a human proposal via `import_espidf_artifact`. Inspect diff queues with `get_sync_status` and consult [ESP-IDF Contract & RTOS Reference](references/espidf-contract-and-rtos.md).
4. **External Build/Test Evidence (`fw_test_case`, `record_firmware_build_run`):** Link firmware tests (`unit`, `integration`, `hil`, `static_analysis`, `timing`) to firmware requirements and record external `idf.py build` / `pytest` / `ctest` runs transparently.
5. **Revalidation & Checks:** Flag affected integrations/links with `notify_revalidation({ target: "firmware_integration" | "requirement_artifact", ... })` and run `validate_project({ projectId, module: "firmware" })` (`FW-001..FW-017`, `XMOD-012..XMOD-016` — `XMOD-016` checks failed/stale firmware builds alongside CAD/Pinout release gates).

## 3. Hard Boundaries

- AutoEDA is NOT a C/C++ compiler or RTOS simulator; never claim recorded build/test runs were executed by AutoEDA.
- Never duplicate GPIO assignments outside `pinout` or power budgets outside `power`.
- Never set `fw_test_case.status` to `passed`/`waived` or set `verifiedBy` as an agent, and never invent MCU peripherals, DMA channels, IRQ numbers, or `sdkconfig` symbols.
