# OpenAI Codex — Instalación de AutoEDA

## Rutas verificadas

- **Skills globales:** `~/.agents/skills/` (y compatibilidad `~/.codex/skills/`)
- **Skills por workspace:** `<workspace>/.agents/skills/` (o `.codex/skills/`)
- **Configuración MCP:** `~/.codex/config.toml` (o `.codex/config.toml`)

## Procedimiento

### 1. Instalar Skills

```bash
npx --yes skills@latest add bach-e3va/autoeda-agent-kit --agent codex --copy -g -y
```

O con el instalador verificado (también fusiona `config.toml` de forma segura):

```bash
node scripts/install.mjs install --client codex
```

### 2. Registrar MCP remoto y completar OAuth 2.1

```bash
codex mcp add autoeda --url https://autoeda-api.bachencode2.workers.dev/mcp
codex mcp login autoeda
codex mcp list
```

Si editas `~/.codex/config.toml` manualmente, **no** añadas `bearer_token_env_var` para que Codex utilice OAuth 2.1 + PKCE:

```toml
[mcp_servers.autoeda]
url = "https://autoeda-api.bachencode2.workers.dev/mcp"
```

### 3. Verificar

Ejecuta `codex mcp list` y en sesión usa `/mcp` o llama a `list_projects`, `agent_permissions` y `list_tasks`.
