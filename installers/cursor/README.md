# Cursor — Instalación, actualización y reparación de AutoEDA

## Rutas documentadas

- **Skills globales:** `~/.cursor/skills/` o `~/.agents/skills/`
- **Skills por workspace:** `<workspace>/.cursor/skills/` o `<workspace>/.agents/skills/`
- **Configuración MCP:** `~/.cursor/mcp.json` (o `<workspace>/.cursor/mcp.json`)

## Procedimiento

### 1. Inspeccionar estado e instalar/actualizar los 10 Skills

```bash
node scripts/install.mjs status --client cursor --json
node scripts/install.mjs install --client cursor
# o si ya está gestionado:
node scripts/install.mjs update --client cursor
# para workspace:
node scripts/install.mjs install --client cursor --scope workspace
```

También compatible con `npx`:

```bash
npx --yes skills@latest add bach-e3va/autoeda-agent-kit --agent cursor --copy -g -y
```

### 2. Comprobar la conexión unificada

Si el instalador ya configuró la entrada de escritorio, sigue directamente con la verificación. Para migrar una entrada remota, repite el comando de instalación con `--unified`. El propietario puede autorizar desde Conexiones en cualquier sesión de su cuenta. Comprueba la referencia indicada por el equipo de origen. Conserva una sola entrada por cliente.

#### Configuración manual exclusiva para el modo remoto

Usa el enlace 1-clic desde https://autoeda.pages.dev/mcp (`cursor://anysphere.cursor-deeplink/mcp/install?...`), o deja que `scripts/install.mjs` fusione exclusivamente `autoeda` en `~/.cursor/mcp.json` conservando el resto de servidores:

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

```bash
node scripts/install.mjs verify --client cursor --check-remote --json
```

Completa el inicio de sesión OAuth 2.1 cuando Cursor lo solicite y verifica llamando a `get_workspace_info` (**47 herramientas** reales y permisos efectivos). Si Cursor mantiene herramientas en caché de una sesión previa, recarga la ventana o reinicia Cursor y abre un chat nuevo.
