# OpenCode — Instalación, actualización y reparación de AutoEDA

## Rutas verificadas

- **Skills globales:** `~/.config/opencode/skills/` (preferida si usas `install.mjs`) o `~/.agents/skills/` (compatible también con `npx skills`). Evita duplicar el mismo Skill en ambas rutas.
- **Skills por workspace:** `<workspace>/.opencode/skills/` o `<workspace>/.agents/skills/`
- **Configuración MCP:** `~/.config/opencode/opencode.jsonc` / `opencode.json` (o en `<workspace>`). Soporta comentarios JSONC (`//`, `/* */`) y tanto la ruta escrita por `opencode mcp add` (`mcp.autoeda`) como el bloque estándar (`mcp.servers.autoeda`).

## Procedimiento

### 1. Inspeccionar estado e instalar/actualizar los 10 Skills

```bash
node scripts/install.mjs status --client opencode --json
node scripts/install.mjs install --client opencode
# o si ya está gestionado:
node scripts/install.mjs update --client opencode
```

O con `npx skills` (retira copias duplicadas dentro del mismo cliente si ya existían en otra ruta):

```bash
npx --yes skills@latest add bach-e3va/autoeda-agent-kit --agent opencode --copy -g -y
```

### 2. Comprobar la conexión unificada

Si el instalador ya configuró la entrada de escritorio, sigue directamente con la verificación. Para migrar una entrada remota, repite el comando de instalación con `--unified`. El propietario puede autorizar desde Conexiones en cualquier sesión de su cuenta. Comprueba la referencia indicada por el equipo de origen. Conserva una sola entrada por cliente.

#### Configuración manual exclusiva para el modo remoto

```bash
opencode mcp list
opencode mcp add autoeda --url https://autoeda-api.bachencode2.workers.dev/mcp
opencode mcp auth autoeda
opencode mcp list
```

> **Nota sobre formato MCP en OpenCode:** `opencode mcp add` escribe `{ "mcp": { "autoeda": { "type": "remote", "url": "..." } } }`. Tanto `verify` como `install` y `uninstall` reconocen ese formato y `mcp.servers.autoeda`. Si quieres unificar hacia `mcp.servers.autoeda`, ejecuta `node scripts/install.mjs install --client opencode --migrate`.

> **Nota sobre `expiresAt: 1970-01-21`:** AutoEDA devuelve `expires_in` en segundos conforme a RFC 6749; algunas versiones de OpenCode muestran ese campo como milisegundos epoch. No afecta el flujo PKCE/OAuth 2.1; si alguna llamada responde `401`, ejecuta `opencode mcp auth autoeda`. También puedes añadir `?toolset=inspect` o un perfil de dominio en la URL si deseas reducir el tamaño del catálogo.

### 3. Verificar

```bash
node scripts/install.mjs verify --client opencode --check-remote --json
```

Y en la sesión comprueba conexión, **47 herramientas** y permisos efectivos con `get_workspace_info` (usa únicamente herramientas vigentes de MCP v3).
