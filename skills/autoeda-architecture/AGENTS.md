# AGENTS.md — AutoEDA Architecture

Read `SKILL.md` first (and `autoeda-mcp` for current MCP rules and compatibility requirements).

## Rules

- Read `get_architecture_overview` (run `compute_context({ projectId, module: "architecture" })` if `MISSING`/`STALE`) before proposing changes.
- Model hardware subsystems as `type: "architecture"` (`block`, `connection`, `bus`), never software layers (`L0/L1/L2`).
- Use `interfaceContract` (`contractVersion: 2`) on typed buses; link blocks/interfaces to requirements and rails in atomic batches (`create_proposal` or `mutate_project`).
- Recompute `compute_context` / `validate_project` explicitly after edits to verify `ARC-001..ARC-026`.
