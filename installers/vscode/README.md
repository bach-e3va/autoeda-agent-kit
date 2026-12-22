# Visual Studio Code (GitHub Copilot) — Instalación, actualización y reparación de AutoEDA

## Rutas documentadas

- **Skills globales:** `~/.copilot/skills/` o `~/.agents/skills/`
- **Skills por workspace:** `<workspace>/.github/skills/` o `<workspace>/.agents/skills/`
- **Configuración MCP:** `<workspace>/.vscode/mcp.json`

## Procedimiento

### 1. Inspeccionar estado e instalar/actualizar los 10 Skills

En workspace (alcance por defecto en VS Code):

```bash
node scripts/install.mjs status --client vscode --scope workspace --json
node scripts/install.mjs install --client vscode --scope workspace
# o si ya está gestionado:
node scripts/install.mjs update --client vscode --scope workspace
```

También compatible con `npx`:

```bash
npx --yes skills@latest add bach-e3va/autoeda-agent-kit --agent github-copilot --copy -y
```

### 2. Comprobar la conexión unificada

Si el instalador ya configuró la entrada de escritorio, sigue directamente con la verificación. Para migrar una entrada remota, repite el comando de instalación con `--unified`. El propietario puede autorizar desde Conexiones en cualquier sesión de su cuenta. Comprueba la referencia indicada por el equipo de origen. Conserva una sola entrada por cliente.

#### Configuración manual exclusiva para el modo remoto

Usa el enlace oficial desde https://autoeda.pages.dev/mcp (`https://vscode.dev/redirect?url=vscode%3Amcp%2Finstall...`), o fusiona `.vscode/mcp.json` conservando otros servidores:

```json
{
  "servers": {
    "autoeda": {
      "type": "http",
      "url": "https://autoeda-api.bachencode2.workers.dev/mcp"
    }
  }
}
```

### 3. Confiar en el servidor, autorizar OAuth y verificar

```bash
node scripts/install.mjs verify --client vscode --scope workspace --check-remote --json
```

Confirma la confianza del servidor cuando VS Code lo solicite, completa OAuth 2.1 y verifica en sesión con `get_workspace_info` (**47 herramientas** reales y permisos efectivos). Si VS Code conserva un catálogo MCP antiguo, recarga la ventana o reinicia el servidor MCP desde la paleta de comandos.
