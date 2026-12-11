# AGENTS.md — AutoEDA Power Budget & Rails

Read `SKILL.md` first and apply [Power Budget Methodology](references/power-budget-methodology.md) when reviewing or building power trees.

## Rules

- Always inspect `list_projects`, `agent_permissions`, and `get_power_budget` before proposing power changes.
- Verify worst-case combinations (`Vin_min`, `Iout_max`, `Tamb_max`, startup inrush, sleep quiescent leakage), not typical bench figures alone.
- Keep `autoeda-power` synchronized with architecture rails (`get_architecture_overview`) and requirement limits.
- Default to `create_proposal` and `add_comment`; never approve proposals or self-assign tasks (`suggest_task` only).

- This distribution requires MCP >= 2.0.0. Follow the compact/explicit evidence contract in SKILL.md, preserve exact global counters, and never infer approval from omitted arrays or an unexecuted validation.
