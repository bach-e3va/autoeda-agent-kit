# AGENTS.md — AutoEDA MCP

Read `SKILL.md` first. It is the operational guide for connecting an external AI agent to AutoEDA via `https://github.com/bach-e3va/autoeda-agent-kit`.

## Goal

The user is an electronics engineer. Automate skill installation and remote MCP configuration according to the real capabilities of the user's client, leaving only OAuth 2.1 login/consent and engineering decisions to the user.

## Rules

- **Official distribution repository:** `https://github.com/bach-e3va/autoeda-agent-kit`.
- **Remote MCP endpoint:** `https://autoeda-api.bachencode2.workers.dev/mcp` (Streamable HTTP + OAuth 2.1 + PKCE S256 + DCR). Never run a local AutoEDA MCP backend or access D1 directly.
- Never write OAuth tokens, bearer secrets, or credentials into configuration files.
- Never delete or overwrite unrelated MCP servers when editing config files. Create backups before modifying existing configs.
- Prefer official CLIs when available (`agy mcp add`, `claude mcp add --transport http`, `codex mcp add` + `codex mcp login`, `opencode mcp add` + `opencode mcp auth`), and safe idempotent merging for JSON/TOML configs.
- Install complete skill directories (including `SKILL.md`, `AGENTS.md`, `manifest.json`, and all `references/`). Never assume a skill is installed without verifying files/hashes on disk.
- Installing AutoEDA never grants permission to modify engineering projects. Wait for explicit OAuth consent and user instructions before writing project data.
- Start with `propose` unless the user explicitly asks for `edit`. Never approve proposals or FSD baselines, never self-assign tasks (`suggest_task` only), and load `autoeda-requirements` for product definition or FSD tasks.

## Verification

After OAuth completes, verify by calling `list_projects`, `agent_permissions`, `list_tasks` (`onlyMine: true`), and `get_fsd_context` (when a project is authorized for product definition). Report only directly observed results.

- This distribution requires MCP >= 2.0.0. Follow the compact/explicit evidence contract in SKILL.md, preserve exact global counters, and never infer approval from omitted arrays or an unexecuted validation.
