# Clientes Web y Móvil (Claude, Google Gemini, ChatGPT) y MCP Genéricos

Los clientes web **no** disponen de acceso al sistema de archivos local, CLI ni archivos de configuración MCP. En estos entornos la instalación **no es automatizable**: el usuario realiza la configuración inicial una sola vez en la versión web y, una vez conectado el servidor MCP, puede trabajar tanto en web como en la app móvil (en las plataformas que sincronizan conectores y Skills en la misma cuenta).

## Alcance real en clientes web

- **No automatizable por el agente:** escribir carpetas de Skills en disco, ejecutar `scripts/install.mjs` / `npx skills`, editar configuración MCP o completar el inicio de sesión OAuth en el navegador.
- **Automatizable tras la conexión manual:** leer los Skills adjuntados en el proyecto/chat y verificar el servidor MCP en vivo mediante `get_workspace_info` (**47 herramientas** en catálogo completo y permisos efectivos).

## Descarga e importación manual de paquetes ZIP

Desde [GitHub Releases](https://github.com/bach-e3va/autoeda-agent-kit/releases/latest) (o la sección **Descarga manual de Skills** en https://autoeda.pages.dev/mcp) puedes descargar:

- **Un ZIP por skill:** `https://github.com/bach-e3va/autoeda-agent-kit/releases/latest/download/<skill-id>.zip` (estructura `<skill-id>/SKILL.md`, `AGENTS.md`, `manifest.json` y `references/`).
- **Colección completa:** `https://github.com/bach-e3va/autoeda-agent-kit/releases/latest/download/autoeda-skills-all.zip` (las 10 carpetas de skills completas).
- **Hashes SHA-256:** `https://github.com/bach-e3va/autoeda-agent-kit/releases/latest/download/SHA256SUMS.txt` (`sha256sum -c SHA256SUMS.txt` o `Get-FileHash`).

- **En Claude (web / móvil):** para importar skills en formato ZIP utiliza cada `<skill-id>.zip` individual (no `autoeda-skills-all.zip`, ya que el cargador de skills espera una carpeta raíz por skill).
- **En Google Gemini (web / móvil):** en `gemini.google.com`, abre **More > Customize > Skills > Create** (*Upload* o *Create Manually*) y carga `SKILL.md` + `references/` desde el ZIP; quedan sincronizados en la app móvil de Gemini e invocables con `/` o `@`.
- **En ChatGPT (web / móvil):** descomprime el ZIP en local y adjunta `SKILL.md` y sus `references/` en tu Project o Custom GPT para reutilizarlos en web y móvil.

## Claude (web)

1. **(Manual)** Abre **Customize > Connectors** y añade un conector remoto con URL:
   `https://autoeda-api.bachencode2.workers.dev/mcp`
2. **(Manual)** Completa el flujo OAuth 2.1 con tu cuenta de Google en AutoEDA.
3. **(Manual)** Importa los ZIP individuales `<skill-id>.zip` o adjunta en el Proyecto o conversación los archivos `SKILL.md` (y sus `references/`) de los 10 skills oficiales en `skills/` según tu flujo:
   - `autoeda-mcp` (conexión remota MCP v3, toolsets, separación READ/WRITE/COMPUTE y permisos)
   - `autoeda-workflow` (coordinación metodológica transversal, planificación, continuidad D1 y eficiencia operativa)
   - `autoeda-requirements` (`system_definition`, requisitos, calidad y FSD)
   - `autoeda-architecture`, `autoeda-power`, `autoeda-components`, `autoeda-pin-assignment` (arquitectura, potencia, BOM y pinout)
   - `autoeda-cad`, `autoeda-firmware` (integración KiCad/EasyEDA Pro y ESP-IDF / HW-FW v2)
   - `autoeda-review` (revisiones independientes de compuerta inter-módulo)
4. **(Verificación en sesión)** Llama a `get_workspace_info` para comprobar versión del servidor, herramientas activas y permisos efectivos sin modificar proyectos.

## Google Gemini (web y móvil)

Configura el conector MCP y los Skills una sola vez desde la versión web (`gemini.google.com`); una vez vinculados a tu cuenta, **se sincronizan automáticamente con la app móvil de Gemini**.

1. **(Manual — MCP remoto)** En `gemini.google.com` (con **Keep Activity** activo o cuenta Gemini Enterprise), abre **Settings > Connected Apps** (o *Personal Intelligence > Connected Apps*), añade un servidor MCP personalizado con URL:
   `https://autoeda-api.bachencode2.workers.dev/mcp`
   (opcionalmente añade `?toolset=inspect` o un perfil de dominio si quieres reducir contexto) y completa el inicio de sesión **OAuth 2.1** con tu cuenta de Google en AutoEDA.
2. **(Manual — Skills)** En `gemini.google.com`, abre en el menú lateral **More > Customize > Skills > Create** (*Upload* o *Create Manually*) y sube `SKILL.md` y las `references/` necesarias de los skills descargados desde GitHub Releases (empezando por `autoeda-mcp`, `autoeda-workflow` y el dominio de tu proyecto).
3. **(Uso en web y móvil)** En cualquier chat de Gemini web o desde la app móvil de Gemini con la misma cuenta, invoca tus Skills con `/` o `@` y verifica la conexión con `get_workspace_info` (sin modificar proyectos).
4. **(Opcional — Gemini CLI en terminal)** Si también usas Gemini CLI en escritorio, puedes registrar el servidor en `~/.gemini/settings.json` (`mcpServers.autoeda.url`) e instalar los Skills en `~/.gemini/skills/`.

## ChatGPT (web y móvil)

Configura el conector MCP y los archivos de Skills desde la versión web (`chatgpt.com`); una vez conectados en tu cuenta, quedan disponibles tanto en web como en la app móvil de ChatGPT.

1. **(Manual — Developer Mode y MCP remoto)** En `chatgpt.com`, abre **Settings > Security** (o **Apps > Advanced**), activa **Developer Mode**, ve a **Apps / Connectors**, selecciona crear un conector/app MCP personalizado con URL:
   `https://autoeda-api.bachencode2.workers.dev/mcp`
   y completa el consentimiento **OAuth 2.1** con tu cuenta de AutoEDA.
   > **Nota sobre planes y app móvil:** Las capacidades de lectura/escritura en conectores personalizados de Developer Mode pueden depender del plan (Business, Enterprise, Edu, Plus o Pro) y de las restricciones activas de tu versión de la app móvil.
2. **(Manual — Skills)** Descarga el ZIP desde GitHub Releases, descomprímelo y carga los `SKILL.md` y `references/` necesarios de los 10 skills oficiales como conocimiento en tu **Project** o **Custom GPT** para reutilizarlos en web y móvil.
3. **(Verificación en sesión)** Comprueba la conexión, herramientas activas y permisos efectivos mediante `get_workspace_info`.

## Cliente MCP genérico

Requisitos mínimos del cliente:
- Soporte de protocolo **MCP `2026-07-28`** y transporte **Streamable HTTP** (`/mcp`).
- Soporte de **OAuth 2.1 con PKCE `S256`**, **Client ID Metadata Documents (CIMD)** o **Dynamic Client Registration** (`/oauth/register`), y descubrimiento RFC 9728/8414 (`/.well-known/oauth-protected-resource/mcp`).

Si el cliente no dispone de instalador específico, descarga los 10 Skills completos desde [`catalog.json`](../../catalog.json) verificando los hashes SHA-256 declarados antes de usarlos y verifica la sesión con `get_workspace_info`.
