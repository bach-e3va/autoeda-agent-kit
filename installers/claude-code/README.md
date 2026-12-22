# Claude Code — Instalación, actualización y reparación de AutoEDA

## Rutas verificadas

- **Skills globales:** `~/.claude/skills/`
- **Skills por workspace:** `<workspace>/.claude/skills/`
- **Configuración MCP:** `~/.claude.json` (global) o `<workspace>/.mcp.json` (workspace)

## Procedimiento

### 1. Inspeccionar estado e instalar/actualizar los 10 Skills

```bash
node scripts/install.mjs status --client claude-code --json
node scripts/install.mjs install --client claude-code
# o si ya está gestionado:
node scripts/install.mjs update --client claude-code
# para workspace:
node scripts/install.mjs install --client claude-code --scope workspace
```

También compatible con `npx`:

```bash
npx --yes skills@latest add bach-e3va/autoeda-agent-kit --agent claude-code --copy -g -y
```

### 2. Comprobar la conexión unificada

Si el instalador ya configuró la entrada de escritorio, sigue directamente con la verificación. Para migrar una entrada remota, repite el comando de instalación con `--unified`. El propietario puede autorizar desde Conexiones en cualquier sesión de su cuenta. Comprueba la referencia indicada por el equipo de origen. Conserva una sola entrada por cliente.

#### Configuración manual exclusiva para el modo remoto

```bash
claude mcp list
claude mcp add --transport http autoeda https://autoeda-api.bachencode2.workers.dev/mcp
claude mcp list
```

Entrada equivalente en `~/.claude.json` / `.mcp.json` (sin tokens estáticos):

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

```bash
node scripts/install.mjs verify --client claude-code --check-remote --json
```

Dentro de Claude Code ejecuta `/mcp`, completa el flujo OAuth 2.1 en el navegador si es necesario y verifica llamando a `get_workspace_info` (**47 herramientas** en catálogo completo y permisos efectivos; si la sesión retiene herramientas antiguas, abre una sesión nueva o reinicia Claude Code).
