# OpenCode — Instalación de AutoEDA

## Rutas verificadas

- **Skills globales:** `~/.config/opencode/skills/` (preferida si usas `install.mjs`) o `~/.agents/skills/` (compatible también con `npx skills --all`). Evita duplicar el mismo Skill en ambas rutas.
- **Skills por workspace:** `<workspace>/.opencode/skills/` o `<workspace>/.agents/skills/`
- **Configuración MCP:** `~/.config/opencode/opencode.jsonc` / `opencode.json` (o en `<workspace>`). Soporta comentarios JSONC (`//`, `/* */`) y tanto la ruta escrita por `opencode mcp add` (`mcp.autoeda`) como el bloque estándar (`mcp.servers.autoeda`).

## Procedimiento

### 1. Instalar Skills

```bash
node scripts/install.mjs install --client opencode
```

O con `npx skills` (recuerda eliminar copias previas en otra ruta para no duplicar Skills):

```bash
npx --yes skills@latest add bach-e3va/autoeda-agent-kit --agent opencode --copy -g -y
```

### 2. Registrar MCP remoto y completar OAuth 2.1

```bash
opencode mcp add autoeda --url https://autoeda-api.bachencode2.workers.dev/mcp
opencode mcp auth autoeda
opencode mcp list
```

> **Nota sobre formato MCP en OpenCode:** `opencode mcp add` escribe `{ "mcp": { "autoeda": { "type": "remote", "url": "..." } } }`. Tanto `verify` como `install` y `uninstall` reconocen ese formato y `mcp.servers.autoeda`. Si quieres unificar manualmente hacia `mcp.servers.autoeda`, ejecuta `node scripts/install.mjs install --client opencode --migrate`.

> **Nota sobre `expiresAt: 1970-01-21`:** AutoEDA devuelve `expires_in: 86400` segundos conforme a RFC 6749; algunas versiones de OpenCode muestran ese campo como milisegundos epoch. No afecta el flujo PKCE/OAuth 2.1; si alguna llamada responde `401`, ejecuta `opencode mcp auth autoeda`.

### 3. Verificar

```bash
node scripts/install.mjs verify --client opencode --check-remote
```

Y comprueba herramientas con `list_projects`, `agent_permissions` y `list_tasks`.
