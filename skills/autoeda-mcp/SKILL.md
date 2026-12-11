---
name: autoeda-mcp
description: >-
  Connect an external AI agent to AutoEDA via remote MCP (Streamable HTTP + OAuth 2.1)
  and manage the AutoEDA Agent Skills ecosystem. Use when installing, configuring,
  updating, or verifying AutoEDA MCP across clients, or selecting the right domain skill.
license: MIT
compatibility: Remote MCP (2026-07-28) over stateless Streamable HTTP and OAuth 2.1 (PKCE S256 + CIMD / DCR).
metadata:
  author: AutoEDA
  version: "1.7.0"
---

# AutoEDA MCP

AutoEDA is an engineering workspace for electronics. This skill connects an external AI agent to the official AutoEDA remote MCP server and coordinates the modular AutoEDA Agent Skills ecosystem. AutoEDA does not run LLMs inside its backend; the external agent runs in the user's client.

## Official Distribution & Endpoint

- **Official Agent Kit (GitHub):** `https://github.com/bach-e3va/autoeda-agent-kit`
- **Remote MCP Endpoint:** `https://autoeda-api.bachencode2.workers.dev/mcp`
- **Protocol, Transport & Auth:** MCP `2026-07-28` over stateless Streamable HTTP · OAuth 2.1 with PKCE (`S256`), Client ID Metadata Documents (CIMD), and Dynamic Client Registration (DCR)
- **Setup Discovery API:** `https://autoeda-api.bachencode2.workers.dev/api/v1/mcp/setup`
- **Versioned Skill Catalog:** `https://autoeda.pages.dev/skills/catalog.json`

> Never build or launch a local MCP server replacement for AutoEDA, and never bypass OAuth or access D1 directly.

## AutoEDA Skills Ecosystem

Load the specialized skill that matches the engineering task (distributed together in `https://github.com/bach-e3va/autoeda-agent-kit`):

- **`autoeda-mcp`** — Client installation, OAuth 2.1 onboarding, server/engine discovery (`get_server_info`), permission inspection, and ecosystem routing.
- **`autoeda-requirements`** — Product definition (`system_definition`), requirements authoring (`requirement`), traceability, `REQ-Q001..REQ-Q019` quality checks, 8 domain packs, and FSD rendering (`format`: `markdown`/`html`/`json`/`sheets`/`all`).
- **`autoeda-architecture`** — System blocks, subsystems, directed interfaces, multipoint buses, ICD analysis, and deterministic `ARC-001..ARC-016` checks.
- **`autoeda-power`** — Power trees (`power_source`, `power_rail`, `power_load`), operating modes, autonomy/thermal calculations, requirement validations, and `PWR-001..PWR-023` checks.
- **`autoeda-components`** — Commercial part curation via live supplier connectors (`search_supplier_parts`, `get_supplier_part`), `COMP-001..COMP-007` + `COMP-PKG-MISMATCH` + `COMP-RATINGS` + `COMP-PROVENANCE`, `get_bom` (`BOM-001..BOM-005`, `BOM-LIBTYPE-UNKNOWN`, `BOM-MODE-COMPAT`), and ActiveBOM AML alternative groups.
- **`autoeda-pin-assignment`** — Pinout profiles (`list_pin_profile_library`, `import_vendor_pin_profile`), physical instances (`component_instance`), signal mapping, deterministic `PIN-001..PIN-026` validation (`evaluate_pin_matrix`, `pin-rules-2.3.0`), replacement impact, and 3-way KiCad/EasyEDA sync (`CAD-PASSIVE-001..004`).
- **`autoeda-cad`** — Schematic sheets, symbols, nets, and PCB metadata organization, deterministic `CAD-001..CAD-015` validation, KiCad/EasyEDA 3-way exchange (`export_project_cad`, `import_project_cad_diff`), `sync_diff_sets` queue inspection, and external ERC/DRC report tracking (`import_cad_validation_report`).
- **`autoeda-firmware`** — Embedded firmware architecture (`fw_component`, drivers linked to Pinout, `fw_interface`, `fw_task`, `fw_state_machine`, `fw_test_case`), deterministic `FW-001..FW-016` checks, HW-FW contract & `autoeda_board_pins.h` generation (`export_firmware_contract`), ESP-IDF parsing (`import_espidf_artifact`), and build/test run evidence (`record_firmware_build_run`).
- **`autoeda-review`** — Independent cross-module gate audit (`validate_project` covering `XMOD-001..XMOD-016` & `XMOD-PIN-BOM`, FMEA `risk` `RSK-001..RSK-004`, suspect links, stale pins, missing data requests, and `render_design_package`) before human baseline or proposal sign-off.

## Mandatory Agent Workflow

1. **Identify the client & environment:**
   Detect **Google Antigravity**, **OpenAI Codex**, **Claude Code**, **Cursor**, **Visual Studio Code**, **OpenCode**, **Claude (web)**, **ChatGPT (web)**, or a generic MCP client. Check OS, Node.js availability, and whether the client supports local files/CLI.
2. **Install complete skills (never `SKILL.md` alone if `references/` exist):**
   - Prefer `npx --yes skills@latest add bach-e3va/autoeda-agent-kit --copy -g -y` (or `--all` / workspace scope `.agents/skills/`).
   - Or use the cross-platform installer in `autoeda-agent-kit`: `node scripts/install.mjs install --client <client>`.
   - In web clients without local filesystem access (Claude web, ChatGPT), attach or paste `SKILL.md` and needed `references/` directly in the conversation.
3. **Configure the remote MCP server safely (idempotent merge):**
   - Preserve all existing MCP servers.
   - Never write OAuth tokens, API keys, or secrets into config files.
   - Use the client-specific method below.
4. **Request OAuth 2.1 authorization (only required human step):**
   - Trigger the client's OAuth flow and ask the user to sign in with Google and authorize project access in `/connections`.
5. **Verify real connectivity & permissions:**
   - Call `get_server_info`, `list_projects`, `agent_permissions`, `list_tasks` (`onlyMine: true`), and read the target module context (`get_fsd_context`, `get_architecture_overview`, `get_power_budget`, `get_bom`, `validate_project`).
   - Report actual verified results. Never claim installation or authorization succeeded without observing tool responses.
6. **Respect AutoEDA governance:**
   - Installing AutoEDA grants **zero** permission to modify engineering projects.
   - Use `create_proposal` (supports `dryRun: true` pre-validation, `tempId` on `create` changes, and `$<tempId>` local references across changes/relations) with `propose` permission (default), `patch_entity` / `batch_update_requirements` / `batch_update_components` (also supporting `dryRun: true`) only when granted `edit` permission, and `suggest_task` to propose new tasks. Agents must never set `verificationState: "human_verified"`.
   - Never approve proposals or FSD baselines, never self-assign tasks, and never change project permissions.

## Client Setup

### Google Antigravity

- **Skill paths:** `~/.gemini/config/skills/` (global), `~/.gemini/config/plugins/autoeda/skills/` (plugin), or `<workspace>/.agents/skills/` (workspace).
- **Recommended MCP CLI:**

```bash
agy mcp add autoeda https://autoeda-api.bachencode2.workers.dev/mcp
agy mcp list
```

- **Or merge into `~/.gemini/config/mcp_config.json` (or `<workspace>/.agents/mcp_config.json`):**

```json
{
  "mcpServers": {
    "autoeda": {
      "url": "https://autoeda-api.bachencode2.workers.dev/mcp"
    }
  }
}
```

After saving, click **Authenticate** in **Customizations > Installed > MCP Servers** (Antigravity App), **Manage MCP Servers** (Antigravity IDE), or run `/mcp` (Antigravity CLI).

### OpenAI Codex

- **Skill paths:** `~/.agents/skills/` or `<workspace>/.agents/skills/` (also compatible with `~/.codex/skills/`).
- **CLI:**

```bash
codex mcp add autoeda --url https://autoeda-api.bachencode2.workers.dev/mcp
codex mcp login autoeda
codex mcp list
```

- **Or merge into `~/.codex/config.toml` / `.codex/config.toml` (omit `bearer_token_env_var` so OAuth 2.1 is used):**

```toml
[mcp_servers.autoeda]
url = "https://autoeda-api.bachencode2.workers.dev/mcp"
```

### Claude Code

- **Skill paths:** `~/.claude/skills/` or `<workspace>/.claude/skills/`.
- **CLI:**

```bash
claude mcp add --transport http autoeda https://autoeda-api.bachencode2.workers.dev/mcp
claude mcp list
```

- **Or merge into `~/.claude.json` / `.mcp.json`:**

```json
{
  "mcpServers": {
    "autoeda": {
      "type": "http",
      "url": "https://autoeda-api.bachencode2.workers.dev/mcp"
    }
  }
}
```

Then run `/mcp` inside Claude Code to complete OAuth 2.1.

### Cursor

- **Skill paths:** `~/.cursor/skills/`, `<workspace>/.cursor/skills/`, `~/.agents/skills/`, or `<workspace>/.agents/skills/`.
- **Merge into `~/.cursor/mcp.json`:**

```json
{
  "mcpServers": {
    "autoeda": {
      "url": "https://autoeda-api.bachencode2.workers.dev/mcp"
    }
  }
}
```

### Visual Studio Code

- **Skill paths:** `~/.copilot/skills/`, `<workspace>/.github/skills/`, `~/.agents/skills/`, or `<workspace>/.agents/skills/`.
- **Merge into `.vscode/mcp.json` or user MCP settings:**

```json
{
  "servers": {
    "autoeda": {
      "type": "http",
      "url": "https://autoeda-api.bachencode2.workers.dev/mcp"
    }
  }
}
```

### OpenCode

- **Skill paths:** `~/.config/opencode/skills/`, `<workspace>/.opencode/skills/`, or `<workspace>/.agents/skills/`.
- **CLI:**

```bash
opencode mcp add autoeda --url https://autoeda-api.bachencode2.workers.dev/mcp
opencode mcp list
opencode mcp auth autoeda
```

### Claude (Web) & ChatGPT (Web)

- **Claude (Web):** Add a remote connector by URL in **Customize > Connectors** pointing to `https://autoeda-api.bachencode2.workers.dev/mcp`, and attach needed `SKILL.md` + `references/` files.
- **ChatGPT (Web):** Requires a workspace connector configured by an administrator (Business/Enterprise).

## Verify & Key Tools (69 Tools Across 9 Skills)

Tools declare strict schemas, behavioral annotations, and `structuredContent`. Context-heavy tools (`list_entities`, `get_architecture_overview`, `get_pinout_context`, `get_cad_context`, `get_firmware_context`, `validate_project`) default to bounded/summary mode (`detail: "summary"`). For `validate_project`, iterate cleanly with `limit: 50` (max `200`) + `offset` whenever `summary.findingsTruncated` / `hasMore` is true instead of immediately dumping `detail: "full"`.

- Workspace & tasks: `get_server_info`, `list_projects`, `get_project`, `agent_permissions`, `list_tasks`, `get_task`, `update_task_status`, `suggest_task`, `report_presence`
- Entities & traceability: `list_entities`, `get_entity`, `list_versions`, `list_relations`, `create_relation`, `delete_relation`, `list_comments`, `add_comment`
- Proposals & direct writes (`dryRun: true` supported): `create_proposal`, `list_proposals`, `get_proposal`, `create_entity`, `update_entity`, `patch_entity`, `batch_update_requirements`, `batch_update_components`
- Requirements & FSD governance: `get_fsd_context`, `check_fsd_readiness`, `render_fsd`, `list_requirement_reviews`, `record_semantic_review`, `list_stakeholder_validations`, `list_requirement_verifications`, `get_requirements_traceability`, `get_cad_firmware_requirements_context`, `link_external_requirement_artifact`, `notify_external_artifact_change`
- Architecture, Power & Suppliers/BOM: `get_architecture_overview`, `get_power_budget`, `get_bom`, `search_supplier_parts`, `get_supplier_part`
- Pinout & CAD pin sync: `get_pinout_context`, `list_pin_profile_library`, `import_vendor_pin_profile`, `propose_pin_assignments`, `evaluate_pin_matrix`, `preview_component_replacement_impact`, `list_pin_matrix_revisions`, `export_cad_pinout`, `get_cad_sync_status`, `import_cad_pinout_diff`
- CAD & Firmware integration: `get_cad_context`, `export_project_cad`, `import_project_cad_diff`, `import_cad_validation_report`, `request_cad_revalidation`, `list_sync_diffs`, `get_sync_diff_detail`, `get_firmware_context`, `export_firmware_contract`, `import_espidf_artifact`, `record_firmware_build_run`, `request_firmware_revalidation`
- Validation, Cascade Impact & Deliverables: `validate_project`, `list_missing_data`, `sync_missing_data_tasks`, `submit_technical_evidence`, `get_entity_cascade_impact`, `render_design_package`

## Updates & Diagnostics

- Update skills cleanly: `npx --yes skills@latest update` or `node scripts/install.mjs update --client <client>` from `https://github.com/bach-e3va/autoeda-agent-kit`.
- If OAuth fails or is cancelled (`access_denied`), re-run client auth and check `/connections` in AutoEDA.
- If `/mcp` returns `401` with `WWW-Authenticate`, the remote endpoint is healthy and awaiting OAuth token completion.

## MCP 2 response and engineering contract

Read `get_server_info` before using contracts. MCP 2 exposes native `entity.data` objects and typed metadata, without raw `*Json` storage columns. Summary readers have bounded pages and exact counters; request optional findings/MDRs/stale details explicitly. Use `compact:false` or `detail:full` only when inspecting evidence, and follow independent pagination metadata. A server version or engine mismatch is not permission to autoapprove engineering decisions. REST/Web compatibility does not imply MCP response compatibility.
