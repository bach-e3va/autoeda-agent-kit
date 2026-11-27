# Claude Code — Instalación de AutoEDA

## Rutas verificadas

- **Skills globales:** `~/.claude/skills/`
- **Skills por workspace:** `<workspace>/.claude/skills/`
- **Configuración MCP:** `~/.claude.json` o `<workspace>/.mcp.json`

## Procedimiento

### 1. Instalar Skills

```bash
npx --yes skills@latest add bach-e3va/autoeda-agent-kit --agent claude-code --copy -g -y
```

O con el instalador verificado:

```bash
node scripts/install.mjs install --client claude-code
```

### 2. Registrar MCP remoto

```bash
claude mcp add --transport http autoeda https://autoeda-api.bachencode2.workers.dev/mcp
claude mcp list
```

Entrada equivalente en `.mcp.json` / `~/.claude.json`:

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

### 3. Autorizar OAuth 2.1 y verificar

Dentro de Claude Code ejecuta `/mcp`, completa el flujo OAuth en el navegador y verifica llamando a `list_projects`, `agent_permissions` y `list_tasks`.
