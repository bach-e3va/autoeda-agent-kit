# AGENTS.md — AutoEDA CAD

Read `SKILL.md` first (and `autoeda-mcp` for shared MCP rules).

## Rules

- Check the PCB manifest for missing evidence. Flag Pinout comparisons in `2-way_fallback` before discussing acceptance.

- Read `get_cad_context` (`compute_context({ projectId, module: "cad" })` if `MISSING`/`STALE`) and `get_sync_status` before exporting/importing.
- Keep `export_cad` / `preview_cad_diff` (COMPUTE, no writes) separate from `record_cad_sync` / `import_cad_diff` / `notify_revalidation` (WRITE).
- Never claim AutoEDA ran native KiCad/EasyEDA ERC/DRC, never approve `sync_diff_sets` or `waived` findings, and never mutate Pinout silently.
