# OpenAI Codex — Instalación, actualización y reparación de AutoEDA

## Rutas verificadas

- **Skills globales:** `~/.agents/skills/` (y compatibilidad `~/.codex/skills/`)
- **Skills por workspace:** `<workspace>/.agents/skills/` (o `<workspace>/.codex/skills/`)
- **Configuración MCP global:** `~/.codex/config.toml`
- **Configuración MCP por workspace:** `<workspace>/.codex/config.toml`

> **Configuración efectiva y duplicados:** Comprueba tanto la ruta global como la del workspace para identificar qué configuración MCP y qué copia de skills prevalecen en tu directorio actual. Respalda y retira copias obsoletas dentro del mismo ámbito sin eliminar instalaciones exclusivas de otros clientes.

## Procedimiento

### 1. Inspeccionar estado e instalar/actualizar los 10 Skills

```bash
# Global:
node scripts/install.mjs status --client codex --json
node scripts/install.mjs install --client codex
# o si ya existe instalación gestionada:
node scripts/install.mjs update --client codex

# Workspace:
node scripts/install.mjs install --client codex --scope workspace
```

También compatible con `npx`:

```bash
npx --yes skills@latest add bach-e3va/autoeda-agent-kit --agent codex --copy -g -y
```

### 2. Comprobar la conexión unificada

Si el instalador ya configuró la entrada de escritorio, sigue directamente con la verificación. Para migrar una entrada remota, repite el comando de instalación con `--unified`. El propietario puede autorizar desde Conexiones en cualquier sesión de su cuenta. Comprueba la referencia indicada por el equipo de origen. Conserva una sola entrada por cliente.

#### Configuración manual exclusiva para el modo remoto

```bash
codex mcp list
codex mcp add autoeda --url https://autoeda-api.bachencode2.workers.dev/mcp
codex mcp login autoeda
codex mcp list
```

Si editas `~/.codex/config.toml` (o `.codex/config.toml`) manualmente, preserva las demás secciones y **no** añadas `bearer_token_env_var` para que Codex utilice OAuth 2.1 + PKCE:

```toml
[mcp_servers.autoeda]
url = "https://autoeda-api.bachencode2.workers.dev/mcp"
```

### 3. Verificar integridad y catálogo efectivo

```bash
node scripts/install.mjs verify --client codex --check-remote --json
# añade --scope workspace si instalaste en el workspace
```

En una sesión autenticada, ejecuta `get_workspace_info` para verificar la versión del servidor, las **47 herramientas** del catálogo completo y tus permisos efectivos (usa únicamente el catálogo v3 vigente, nunca interfaces retiradas de versiones anteriores).

> **Sesiones antiguas en Codex:** Una sesión previa de Codex puede retener un catálogo MCP antiguo en caché tras actualizar MCP o `config.toml`. Si ocurre, abre una **sesión nueva** (o reinicia Codex) y verifica únicamente con `get_workspace_info` sin reinstalar los skills.
