# Google Antigravity — Instalación de AutoEDA

## Rutas reales verificadas

- **Skills globales:** `~/.gemini/config/skills/`
- **Skills por workspace:** `<workspace>/.agents/skills/`
- **Plugin nativo (alternativa empaquetada):** `~/.gemini/config/plugins/autoeda/`
- **Configuración MCP global:** `~/.gemini/config/mcp_config.json` (clave `"mcpServers"."autoeda"."url"`, alias legado `"serverUrl"` también aceptado)
- **Configuración MCP por workspace:** `<workspace>/.agents/mcp_config.json`

## Opción recomendada (Skills + MCP remoto)

### 1. Instalar Skills completos

Con `npx skills`:

```bash
npx --yes skills@latest add bach-e3va/autoeda-agent-kit --copy -g -y
```

O con el instalador verificado (incluye validación SHA-256 y soporte de `update` / `rollback`):

```bash
node scripts/install.mjs install --client antigravity
```

Para instalar como **plugin nativo de Antigravity** (en `~/.gemini/config/plugins/autoeda/`, validado con `agy plugin validate --strict`):

```bash
node scripts/install.mjs install --client antigravity --plugin --skills-only
```

### 2. Registrar MCP remoto (conservando servidores previos)

Con CLI oficial de Antigravity:

```bash
agy mcp add autoeda https://autoeda-api.bachencode2.workers.dev/mcp
agy mcp list
```

O dejando que `scripts/install.mjs` fusione de forma idempotente en `~/.gemini/config/mcp_config.json`:

```json
{
  "mcpServers": {
    "autoeda": {
      "url": "https://autoeda-api.bachencode2.workers.dev/mcp"
    }
  }
}
```

### 3. Autorizar OAuth 2.1 (intervención humana)

- En **Antigravity App**: abre **Customizations > Installed > MCP Servers** y pulsa **Authenticate** en `autoeda`.
- En **Antigravity IDE**: abre **Manage MCP Servers** y completa OAuth.
- En **Antigravity CLI**: ejecuta `/mcp`.

### 4. Verificar

```bash
node scripts/install.mjs verify --client antigravity --check-remote
```

Y mediante herramientas MCP en el chat: `list_projects`, `agent_permissions`, `list_tasks` (`onlyMine: true`), `get_fsd_context`.
