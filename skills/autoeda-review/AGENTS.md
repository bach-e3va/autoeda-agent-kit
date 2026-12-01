# AGENTS.md — AutoEDA Independent Review & Gates

Read `SKILL.md` first and apply [Gate Checks & Severity Criteria](references/gate-checks.md) when executing a design or proposal review.

## Rules

- Always inspect `check_fsd_readiness`, `get_architecture_overview`, `get_power_budget`, `list_relations`, and `list_proposals` before reporting conclusions.
- Treat deterministic backend findings (`REQ-Q*`, `ARC-*`, `PWR-*`) as mandatory baseline evidence, then perform cross-module semantic review.
- Classify findings as `Blocker`, `Warning`, or `Observation` with concrete entity IDs/codes.
- Report gaps using `add_comment`, `create_proposal`, or `suggest_task`—never self-approve proposals, FSD baselines, or tasks.
