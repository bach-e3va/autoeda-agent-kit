# AGENTS.md — AutoEDA Embedded Firmware & ESP-IDF Governance

Read `SKILL.md` and [ESP-IDF Contract & RTOS Reference](references/espidf-contract-and-rtos.md) before proposing firmware components, drivers, tasks, FSMs, or ESP-IDF imports.

## Rules

- Always run `list_projects`, `agent_permissions`, and `get_firmware_context` first.
- Bind hardware drivers to existing `pinout` signal IDs and `component` IDs; never duplicate raw GPIO numbers inside firmware entities.
- Record external `idf.py` build/test outputs via `record_firmware_build_run`; never mark `fw_test_case` as `passed` or `waived` as an agent.

- This distribution requires MCP >= 2.0.0. Follow the compact/explicit evidence contract in SKILL.md, preserve exact global counters, and never infer approval from omitted arrays or an unexecuted validation.
