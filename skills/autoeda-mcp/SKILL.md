---
name: autoeda-mcp
description: >-
  Connect an external AI agent to AutoEDA via remote MCP (Streamable HTTP + OAuth 2.1)
  and manage AutoEDA Agent Skills. Use when the user asks to install, configure,
  update, or verify AutoEDA, or work with AutoEDA projects, system definitions,
  requirements, FSD baselines, architecture, power budgets, components, tasks, or proposals.
license: MIT
compatibility: Remote MCP over Streamable HTTP and OAuth 2.1 (PKCE S256 + DCR).
metadata:
  author: AutoEDA
  version: "1.2.0"
---

# AutoEDA MCP

AutoEDA is an engineering workspace for electronics. This skill connects an external AI agent to the official AutoEDA remote MCP server and keeps AutoEDA skills and setup clean, idempotent, and verifiable. AutoEDA does not run LLMs inside its backend; the agent runs in the user's client.

## Official Distribution & Endpoint

- **Official Agent Kit (GitHub):** `https://github.com/bach-e3va/autoeda-agent-kit`
- **Remote MCP Endpoint:** `https://autoeda-api.bachencode2.workers.dev/mcp`
- **Transport & Auth:** Streamable HTTP · OAuth 2.1 with PKCE (`S256`) and Dynamic Client Registration (DCR)
- **Setup Discovery API:** `https://autoeda-api.bachencode2.workers.dev/api/v1/mcp/setup`
- **Versioned Skill Catalog:** `https://autoeda.pages.dev/skills/catalog.json`

> Never build or launch a local MCP server replacement for AutoEDA, and never bypass OAuth or access D1 directly.

## Companion Skills

- **`autoeda-requirements`**: load for product definition, stakeholder interviews, `system_definition`, `requirement` authoring, traceability relations, deterministic quality checks (`REQ-Q001`..`REQ-Q014`), and FSD rendering.
- Both skills are distributed together in `https://github.com/bach-e3va/autoeda-agent-kit`.

## Mandatory Agent Workflow

1. **Identify the client & environment:**
   Detect **Google Antigravity**, **OpenAI Codex**, **Claude Code**, **Cursor**, **Visual Studio Code**, **OpenCode**, **Claude (web)**, **ChatGPT (web)**, or a generic MCP client. Check OS, Node.js availability, and whether the client supports local files/CLI.
2. **Install complete skills (never `SKILL.md` alone if `references/` exist):**
   - Prefer `npx --yes skills@latest add bach-e3va/autoeda-agent-kit --copy -g -y` (or `--all` / workspace scope `.agents/skills/`).
   - Or use the cross-platform installer in `autoeda-agent-kit`: `node scripts/install.mjs install --client <client>`.
   - In web clients without local filesystem access (Claude web, ChatGPT), provide or attach `SKILL.md` and required `references/` directly in the project or conversation.
3. **Configure the remote MCP server safely (idempotent merge):**
   - Preserve all existing MCP servers.
   - Never write OAuth tokens, API keys, or secrets into config files.
   - Use the client-specific method below.
4. **Request OAuth 2.1 authorization (only required human step):**
   - Trigger the client's OAuth flow and ask the user to sign in with Google and authorize project access in the browser (`/connections`).
5. **Verify real connectivity & tools:**
   - Call `list_projects`, `agent_permissions`, `list_tasks` (`onlyMine: true`), and `get_fsd_context` / `check_fsd_readiness` when working on product definition.
   - Report actual verified results. Never claim installation or authorization succeeded without checking.
6. **Respect AutoEDA governance:**
   - Installing AutoEDA grants **zero** permission to modify engineering projects.
   - Use `create_proposal` with `propose` permission (default), `patch_entity` / `batch_update_*` only when granted `edit` permission, and `suggest_task` to propose new tasks.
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

*(Note: `"serverUrl"` is also accepted as a legacy alias in Antigravity, while `"url"` is the current schema.)*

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
- **CLI (preferred — OpenCode V2 uses `mcp.servers`):**

```bash
opencode mcp add autoeda --url https://autoeda-api.bachencode2.workers.dev/mcp
opencode mcp list
opencode mcp auth autoeda
```

### Claude (Web)

Add a remote connector by URL in **Customize > Connectors** pointing to `https://autoeda-api.bachencode2.workers.dev/mcp`. Attach or paste `SKILL.md` (and `autoeda-requirements/SKILL.md` + `references/`) in the project or chat because web clients have no local filesystem skill directory.

### ChatGPT (Web)

ChatGPT requires a workspace connector configured by an administrator (Business/Enterprise). Guide the user rather than attempting local file modifications.

## Verify & Key Tools

Verify live MCP connectivity and read permissions:

- `list_projects`, `get_project`, `agent_permissions`
- `list_tasks` (`onlyMine: true`), `get_task`, `report_presence`
- `list_entities`, `get_entity`, `list_versions`, `list_relations`, `list_comments`
- `get_fsd_context`, `check_fsd_readiness`, `render_fsd` (Engineering Definition & FSD)
- `get_architecture_overview` (Architecture, ICD & `ARC-001`..`ARC-013`)
- `get_power_budget` (Power budget & `PWR-001`..`PWR-022`)

## Permissions & Governance

- `read`: read-only access.
- `propose`: create pending proposals (`create_proposal`: `create`, `update` with `dataPatch`, `delete`, `create_relation`, `delete_relation`) and `add_comment`. Human approves in AutoEDA UI.
- `edit`: direct audited writes (`create_entity`, `update_entity`, `patch_entity`, `batch_update_requirements`, `batch_update_components`, `create_relation`, `delete_relation`).
- `suggest_task`: propose a task for human review; `update_task_status`: update status of an already-assigned task.
- **Hard limits:** Agents cannot self-assign tasks, approve proposals, approve FSD baselines, or grant/modify project permissions.

## Updates & Diagnostics

- Update skills cleanly without losing local MCP config: `npx --yes skills@latest update` or `node scripts/install.mjs update --client <client>` from `https://github.com/bach-e3va/autoeda-agent-kit`.
- If OAuth fails or is cancelled (`access_denied`), re-run client auth and check `/connections` in AutoEDA.
- If `/mcp` returns `401` with `WWW-Authenticate`, the remote endpoint is healthy and awaiting OAuth token completion.
