# AGENTS.md — AutoEDA Components & AML

Read `SKILL.md` first and check [Selection & AML Guide](references/selection-and-aml.md) before curating parts or BOM updates.

## Rules

- Always start with `list_projects`, `agent_permissions`, and `list_entities` (`type: "component"`).
- Verify electrical and thermal derating (MLCC DC-bias, MOSFET `Vds`/`Tj`, TVS standoff vs max steady-state voltage) against `get_power_budget` and `get_architecture_overview`.
- Document alternates and lifecycle/single-source risks explicitly; never invent MPNs, stock, or ratings.
- Default to `create_proposal` and `add_comment`; use `batch_update_components` only when explicitly granted `edit` writes and requested by the user.
