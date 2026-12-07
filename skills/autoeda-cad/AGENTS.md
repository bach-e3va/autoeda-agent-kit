# AGENTS.md — AutoEDA CAD Integration & Governance

Read `SKILL.md` and [CAD Integration & 3-Way UID Sync Reference](references/cad-sync-and-erc.md) before managing CAD artifacts, 3-way diffs, or external ERC/DRC reports.

## Rules

- Always inspect `list_projects`, `agent_permissions`, and `get_cad_context` first.
- Keep `components`, `pinout`, and `power` as sources of truth for MPNs, pin mappings, and electrical rails; CAD entities reflect and link to them.
- Default to `create_proposal`, `import_project_cad_diff`, `import_cad_validation_report`, and `add_comment`; never waive ERC/DRC errors or approve proposals.
