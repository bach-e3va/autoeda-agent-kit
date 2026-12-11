# AGENTS.md — AutoEDA Pin Assignment & Validation

Read `SKILL.md` first and load [Pin Validation & Provenance Guide](references/pin-validation-and-provenance.md) before creating pin profiles or proposing pin assignments.

## Rules

- Always start with `list_projects`, `agent_permissions`, and `get_pinout_context`.
- Distinguish `interface` (Architecture), `signal` (`kind: "signal"`), `pin` (`pin_profile`), `pad` (`pinPadMappings`), `net`, and `instance` (`component_instance`).
- Evidence before inference: cite manufacturer, document title, MPN, package, revision, and table/section in `provenance`. Mark missing specs as incomplete, never guess.
- Default to `create_proposal` + `add_comment`; never attempt to approve pin matrix revisions or overwrite CAD files silently.

- This distribution requires MCP >= 2.0.0. Follow the compact/explicit evidence contract in SKILL.md, preserve exact global counters, and never infer approval from omitted arrays or an unexecuted validation.
