# AGENTS.md — AutoEDA Architecture & ICD

Read `SKILL.md` first and check [Buses and ICD](references/buses-and-icd.md) before modifying architecture entities.

## Rules

- Always start with `list_projects`, `agent_permissions`, and `get_architecture_overview`.
- Model physical hardware subsystems, ports, voltage domains, and ICD links—never firmware abstraction layers.
- Resolve or explicitly justify `ARC-001..ARC-013` ERC warnings (especially cross-domain voltage mismatches and missing return/isolation details).
- Use `create_proposal` and `add_comment` by default; never approve proposals or self-assign tasks (`suggest_task` only).
