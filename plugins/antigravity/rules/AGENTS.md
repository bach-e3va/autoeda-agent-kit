# AutoEDA Rules

- AutoEDA uses the official remote MCP endpoint `https://autoeda-api.bachencode2.workers.dev/mcp` over Streamable HTTP and OAuth 2.1 (PKCE S256 + DCR). Never run a local MCP server replacement or access D1 directly.
- Installing or enabling AutoEDA never grants permission to modify engineering projects. Always inspect `list_projects` and `agent_permissions` first.
- Start with `propose` (`create_proposal` and `add_comment`) unless the user explicitly granted and requested direct `edit` writes.
- Never approve proposals or FSD baselines, never self-assign tasks (`suggest_task` only), and load `autoeda-requirements` for product definition, requirements, or FSD tasks.
