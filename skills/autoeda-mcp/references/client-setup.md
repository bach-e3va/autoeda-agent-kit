# AutoEDA MCP Client Setup & Local Router Reference

> Load this reference only during initial MCP client installation, OAuth onboarding, or `autoeda-bridge mcp-local` setup. Already-connected agents do not need to load this file.

## 1. Desktop Connection (`autoeda-mcp-local`)

Use the remote MCP (`https://autoeda-api.bachencode2.workers.dev/mcp`) as the authoritative source. For heavy local computation without consuming Cloudflare Workers Free `10 ms` CPU (and without asking the user for a second Bridge permission), use the official unified `stdio` router (`autoeda-bridge mcp-local`):

```json
{
  "mcpServers": {
    "autoeda": {
      "command": "node",
      "args": ["/path/to/autoeda-agent-kit/bridge/autoeda-bridge.mjs", "mcp-local"]
    }
  }
}
```

- Reuses the **exact same OAuth 2.1 MCP authorization** (`/connections?request=...`, `autoeda-bridge mcp-login` or automatic browser login on first run -> `~/.autoeda/mcp-oauth.json`).
- Exposes a single clean tool catalog (no duplicate `local_*` names), runs heavy exploratory computes locally with `executionMode: "mcp_local"`, `authoritative: false`, and forwards reads/writes/certifications to the remote MCP (falling back locally on HTTP `503`/`1102` for supported computes).
- Legacy Bridge credentials (`abridge_*` against `/api/v1/bridge/projects/:projectId/...`) remain reserved for linking local **KiCad / EasyEDA Pro / ESP-IDF** folders.
- Every local compute response carries `executionMode: "mcp_local"`, `authoritative: false`, `engineVersion`, `evaluatorVersion`, `buildVersion`, and `fingerprint`. Confirm critical milestones on the remote server before any human gate.

## 2. Installing Complete Skills & Client Commands

1. **Install complete skills (including `references/`):**
   - Desktop: run `node scripts/install.mjs install --client <client>` in the verified Agent Kit (`https://github.com/bach-e3va/autoeda-agent-kit`). Keep a working remote connection unless migrating with `--unified`. Use one server. The installer checks the router before switching. Never copy credentials from the host client.
   - If needed, the owner can approve the request in Connections from any signed-in device within 10 minutes. Use the QR, link, temporary code or `--email` for an in-app notification. Match the reference with the originating PC. Only request `--tools`, `--dir`, `--operations` and optional `--search-dir` for requested file work. Wait for verified access before reporting success.
   - Web/mobile clients (Claude / Google Gemini / ChatGPT): configure the remote MCP URL in the web UI (which syncs to mobile where supported) and upload/attach `SKILL.md` + needed `references/`.
2. **Remote-only configuration (preserve existing servers, never write tokens into config):**
   - **Antigravity:** `agy mcp add autoeda https://autoeda-api.bachencode2.workers.dev/mcp` (or `~/.gemini/config/mcp_config.json`), then **Authenticate** / `/mcp`.
   - **OpenAI Codex:** `codex mcp add autoeda --url https://autoeda-api.bachencode2.workers.dev/mcp` then `codex mcp login autoeda`.
   - **Claude Code:** `claude mcp add --transport http autoeda https://autoeda-api.bachencode2.workers.dev/mcp`, then `/mcp`.
   - **Cursor / VS Code / OpenCode:** merge `url` in `~/.cursor/mcp.json` / `.vscode/mcp.json` (`"type": "http"`) / `opencode mcp add autoeda --url ... && opencode mcp auth autoeda`.
