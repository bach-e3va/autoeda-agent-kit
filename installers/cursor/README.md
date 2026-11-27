# Cursor — Instalación de AutoEDA

## Rutas documentadas

- **Skills globales:** `~/.cursor/skills/` o `~/.agents/skills/`
- **Skills por workspace:** `<workspace>/.cursor/skills/` o `<workspace>/.agents/skills/`
- **Configuración MCP:** `~/.cursor/mcp.json` (o `<workspace>/.cursor/mcp.json`)

## Procedimiento

### 1. Instalar Skills

```bash
npx --yes skills@latest add bach-e3va/autoeda-agent-kit --agent cursor --copy -g -y
```

O con el instalador verificado:

```bash
node scripts/install.mjs install --client cursor
```

### 2. Configurar MCP remoto

Usa el enlace 1-clic desde https://autoeda.pages.dev/mcp (`cursor://anysphere.cursor-deeplink/mcp/install?...`), o deja que `scripts/install.mjs` fusione en `~/.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "autoeda": {
      "url": "https://autoeda-api.bachencode2.workers.dev/mcp"
    }
  }
}
```

### 3. Autorizar OAuth 2.1 y verificar

Completa el inicio de sesión OAuth cuando Cursor lo solicite y verifica con `list_projects` y `agent_permissions`.
