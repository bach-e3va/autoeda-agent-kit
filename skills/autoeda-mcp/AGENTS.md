# AGENTS.md — AutoEDA MCP

Read `SKILL.md` first. Connect via `https://autoeda-api.bachencode2.workers.dev/mcp` (or `?toolset=<profile>`) using OAuth 2.1 (`S256` PKCE + CIMD/DCR).

## Rules

- Never run a local AutoEDA MCP server, write OAuth tokens to configs, or overwrite unrelated MCP servers.
- Install complete skill folders (`SKILL.md`, `AGENTS.md`, `manifest.json`, `references/`).
- Startup in one call via `get_workspace_info` (pass `projectId` if known).
- Respect READ / WRITE / COMPUTE separation, `idempotencyKey` recovery, and human-only approvals (`create_proposal` for `propose`; `mutate_project` only with `edit`). Never set `human_verified`, approve baselines/proposals/revisions, or self-assign tasks (`manage_task`).
- Requires AutoEDA MCP >= 3.0.0.
