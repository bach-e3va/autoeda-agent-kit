# AutoEDA Rules

- AutoEDA uses the official remote MCP endpoint `https://autoeda-api.bachencode2.workers.dev/mcp` over Streamable HTTP and OAuth 2.1 (PKCE S256 + DCR) as the authoritative source. For heavy desktop computation, the official `bridge/autoeda-bridge.mjs mcp-local` (`authoritative: false`, `abridge_*` credentials) is permitted as a complement; never replace D1, use human cookies as technical credentials, or access D1 directly.
- Installing or enabling AutoEDA never grants permission to modify engineering projects. Always inspect `get_workspace_info` first.
- Start with `propose` (`create_proposal` and `add_comment`) unless the user explicitly granted and requested direct `edit` writes (`mutate_project`).
- Never approve proposals or FSD baselines, never self-assign tasks (`manage_task` with `action: "suggest"` only), and load `autoeda-requirements` for product definition, requirements, or FSD tasks.
