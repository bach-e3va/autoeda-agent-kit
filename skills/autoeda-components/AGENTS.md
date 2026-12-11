# AGENTS.md — AutoEDA Components & AML

Read `SKILL.md` first and follow [Selection & AML Guide](references/selection-and-aml.md) plus [Component Research Protocol v2.4](references/component-research-v2.4.md) before curating parts or BOM updates.

## Rules

- Always start with `list_projects`, `agent_permissions`, `list_entities` (`type: "component"`), and `get_bom`.
- Use live connectors (`search_supplier_parts`, `get_supplier_part`) for commercial checks (`queryId`, `checkedAt`, `accessStatus: LIVE|PARTIAL|NONE`, `stock`, `moq`, `libraryType`); apply the `LIVE` / `LISTED_STOCK_UNKNOWN` / `TECHNICAL_PRESELECTION` gate honestly without mixing channels when `jlcpcb` is required.
- Verify electrical and thermal derating (Recommended Operating Conditions vs AMR; MLCC DC-bias, MOSFET `Vds`/`Tj`, TVS standoff) against `get_power_budget` and `get_architecture_overview`, resolving `COMP-RATINGS`, `COMP-PROVENANCE`, and `COMP-PKG-MISMATCH`.
- Document alternates and lifecycle/single-source risks explicitly; emit implied peripheral/footprint/pinout changes via `DERIVED_PROPOSAL` (`create_proposal`).
- Default to `create_proposal` (`dryRun: true` before submitting complex batches) and `add_comment`; use `batch_update_components` only when explicitly granted `edit` writes and requested by the user.

- This distribution requires MCP >= 2.0.0. Follow the compact/explicit evidence contract in SKILL.md, preserve exact global counters, and never infer approval from omitted arrays or an unexecuted validation.
