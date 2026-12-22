# Google Antigravity — Instalación, actualización y reparación de AutoEDA

## Rutas reales verificadas

- **Plugin nativo (recomendado si el plugin ya está instalado):** `~/.gemini/config/plugins/autoeda/` (skills en `~/.gemini/config/plugins/autoeda/skills/`)
- **Skills globales:** `~/.gemini/config/skills/`
- **Skills por workspace:** `<workspace>/.agents/skills/`
- **Configuración MCP global:** `~/.gemini/config/mcp_config.json` (clave `"mcpServers"."autoeda"."url"`, alias legado `"serverUrl"` también aceptado)
- **Configuración MCP por workspace:** `<workspace>/.agents/mcp_config.json`

> **Un único método activo:** No mantengas simultáneamente copias de los mismos skills en el plugin nativo, `~/.gemini/config/skills/` y `.agents/skills/`. Si encuentras versiones obsoletas o duplicadas que Antigravity pueda cargar (por ejemplo copias viejas en `~/.gemini/config/skills/autoeda-*`), respáldalas fuera de las rutas activas y retíralas, **sin eliminar** `~/.agents/skills/` si es utilizado por OpenAI Codex u otro agente.

## Procedimiento

### 1. Inspeccionar el entorno y elegir método único

Comprueba si ya existe plugin nativo, skills globales o skills de workspace:

```bash
node scripts/install.mjs status --client antigravity --plugin --json
node scripts/install.mjs status --client antigravity --json
node scripts/install.mjs status --client antigravity --scope workspace --json
```

### 2. Instalar o actualizar los 10 Skills completos

- **Opción A — Plugin nativo de Antigravity (recomendado si existe `~/.gemini/config/plugins/autoeda/`):**
  ```bash
  node scripts/install.mjs install --client antigravity --plugin --skills-only
  # o si ya está gestionado:
  node scripts/install.mjs update --client antigravity --plugin --skills-only
  ```
  Si `agy` está disponible, valida el plugin:
  ```bash
  agy plugin validate --strict ~/.gemini/config/plugins/autoeda --json
  ```
- **Opción B — Skills globales (`~/.gemini/config/skills/`):**
  ```bash
  node scripts/install.mjs install --client antigravity
  # o:
  node scripts/install.mjs update --client antigravity
  ```
- **Opción C — Skills por workspace (`<workspace>/.agents/skills/`):**
  ```bash
  node scripts/install.mjs install --client antigravity --scope workspace
  ```

### 3. Comprobar la conexión unificada

Si el instalador ya configuró la entrada de escritorio, sigue directamente con la verificación. Para migrar una entrada remota, repite el comando de instalación con `--unified`. El propietario puede autorizar desde Conexiones en cualquier sesión de su cuenta. Comprueba la referencia indicada por el equipo de origen. Conserva una sola entrada por cliente.

#### Configuración manual exclusiva para el modo remoto

Comprueba primero la configuración existente con `agy mcp list` (o inspecciona `~/.gemini/config/mcp_config.json`). Si falta o apunta a otro destino:

```bash
agy mcp add autoeda https://autoeda-api.bachencode2.workers.dev/mcp
agy mcp list
```

Equivalente JSON (catálogo completo de 47 herramientas por defecto, sin tokens estáticos):

```json
{
  "mcpServers": {
    "autoeda": {
      "url": "https://autoeda-api.bachencode2.workers.dev/mcp"
    }
  }
}
```

### 4. Autorizar OAuth 2.1 (solo si la autorización falta o expiró)

- **Antigravity App:** **Customizations > Installed > MCP Servers > AutoEDA > Authenticate**.
- **Antigravity IDE:** **Manage MCP Servers**.
- **Antigravity CLI:** `/mcp`.

### 5. Verificar integridad y catálogo efectivo en sesión

```bash
node scripts/install.mjs verify --client antigravity --check-remote --json
# añade --plugin o --scope workspace según el método elegido
```

En la sesión autenticada, comprueba con `get_workspace_info` la versión real del servidor (`4.0.0`+), las **47 herramientas** reales del catálogo completo (o el `?toolset=` elegido, como `?toolset=inspect`) y tus permisos efectivos (usa únicamente herramientas vigentes de MCP v3, nunca interfaces retiradas de versiones anteriores).

> **Cómputo local opcional en escritorio (`mcp-local`):** Para proyectos grandes o búsquedas CSP pesadas sin consumir la cuota de 10 ms de CPU de Cloudflare Free, puedes añadir opcionalmente `autoeda-local` apuntando a `node /ruta/autoeda-agent-kit/bridge/autoeda-bridge.mjs mcp-local` (autenticado con `abridge_*`; resultados `authoritative: false`). El MCP remoto OAuth sigue siendo la fuente autoritativa.

> **Si Antigravity conserva un catálogo antiguo en caché** (por ejemplo 70 herramientas o herramientas retiradas), **no** reinstales repetidamente los skills ni modifiques el servidor remoto: solicita reiniciar completamente la aplicación Antigravity, abrir una sesión nueva y repetir únicamente la verificación con `get_workspace_info`.
