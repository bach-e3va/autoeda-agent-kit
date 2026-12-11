# AGENTS.md — AutoEDA Architecture & ICD

Read `SKILL.md` first and check [Buses and ICD](references/buses-and-icd.md) before modifying architecture entities.

## Rules

- Always start with `list_projects`, `agent_permissions`, and `get_architecture_overview`.
- Model physical hardware subsystems, ports, voltage domains, and ICD links—never firmware abstraction layers.
- Resolve or explicitly justify `ARC-001..ARC-016` ERC warnings (especially cross-domain voltage mismatches and missing return/isolation details).
- Use `create_proposal` and `add_comment` by default; never approve proposals or self-assign tasks (`suggest_task` only).

- This distribution requires MCP >= 2.0.0. Follow the compact/explicit evidence contract in SKILL.md, preserve exact global counters, and never infer approval from omitted arrays or an unexecuted validation.
