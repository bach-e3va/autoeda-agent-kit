# AGENTS.md — AutoEDA Firmware

Read `SKILL.md` first (and `autoeda-mcp` for shared MCP rules).

## Rules

- Report truncated ESP-IDF scans as `FW-017` with their excluded file count. Preserve independent `FW-013` findings.

- Read `get_firmware_context` (`compute_context({ projectId, module: "firmware" })` if `MISSING`/`STALE`) and `get_pinout_context` first.
- Bind drivers to `pinout` signal IDs and `component` IDs via `hardwareBindings`; never duplicate raw GPIO pins in firmware entities.
- Use HW-FW v2 exclusively (`export_firmware_contract`), keep `parse_espidf_artifact` (COMPUTE) separate from `import_espidf_artifact` (WRITE), and record external builds via `record_firmware_build_run` without auto-passing `fw_test_case`.
