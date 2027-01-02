# AGENTS.md — AutoEDA Pin Assignment

Read `SKILL.md` first (and `autoeda-mcp` for current MCP rules).

## Rules

- Disclose `2-way_fallback` and the missing synchronized base. Never authorize bulk acceptance or approve a diff set.

- Read `get_pinout_context` (`compute_context({ projectId, module: "pinout" })` if `MISSING`/`STALE`) and `list_pin_profile_library` before proposing assignments.
- Separate parsing/preview (`parse_vendor_pin_profile`, `preview_cad_diff`, `export_cad`) from writes (`import_vendor_pin_profile`, `import_cad_diff`, `record_cad_sync`).
- Run `compute_pinout` (`propose` / `evaluate` / `compare_revisions`) explicitly; never confirm assignments, mark `verified: true` unverified, or approve pin revisions.
