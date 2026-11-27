# Visual Studio Code (GitHub Copilot) — Instalación de AutoEDA

## Rutas documentadas

- **Skills globales:** `~/.copilot/skills/` o `~/.agents/skills/`
- **Skills por workspace:** `<workspace>/.github/skills/` o `<workspace>/.agents/skills/`
- **Configuración MCP:** `<workspace>/.vscode/mcp.json`

## Procedimiento

### 1. Instalar Skills

En workspace:

```bash
npx --yes skills@latest add bach-e3va/autoeda-agent-kit --agent github-copilot --copy -y
```

O con el instalador verificado:

```bash
node scripts/install.mjs install --client vscode --scope workspace
```

### 2. Configurar MCP remoto

Usa el enlace oficial desde https://autoeda.pages.dev/mcp (`https://vscode.dev/redirect?url=vscode%3Amcp%2Finstall...`), o fusiona `.vscode/mcp.json`:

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

Confirma la confianza del servidor cuando VS Code lo solicite, completa OAuth 2.1 y verifica con `list_projects` y `agent_permissions`.
