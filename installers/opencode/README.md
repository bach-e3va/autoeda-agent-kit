# OpenCode — Instalación de AutoEDA

## Rutas verificadas

- **Skills globales:** `~/.config/opencode/skills/` o `~/.agents/skills/`
- **Skills por workspace:** `<workspace>/.opencode/skills/` o `<workspace>/.agents/skills/`
- **Configuración MCP:** `opencode.jsonc` / `opencode.json` (esquema `mcp.servers`)

## Procedimiento

### 1. Instalar Skills

```bash
npx --yes skills@latest add bach-e3va/autoeda-agent-kit --agent opencode --copy -g -y
```

O con el instalador verificado:

```bash
node scripts/install.mjs install --client opencode
```

### 2. Registrar MCP remoto y completar OAuth 2.1

```bash
opencode mcp add autoeda --url https://autoeda-api.bachencode2.workers.dev/mcp
opencode mcp auth autoeda
opencode mcp list
```

Formato equivalente en `opencode.jsonc`:

```json
{
  "mcp": {
    "servers": {
      "autoeda": {
        "type": "remote",
        "url": "https://autoeda-api.bachencode2.workers.dev/mcp"
      }
    }
  }
}
```

### 3. Verificar

Verifica herramientas con `list_projects`, `agent_permissions` y `list_tasks`.
