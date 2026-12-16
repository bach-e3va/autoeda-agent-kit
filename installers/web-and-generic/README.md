# Clientes Web (Claude, ChatGPT) y MCP Genéricos

Los clientes web **no** disponen de acceso al sistema de archivos local, CLI ni archivos de configuración MCP. En estos entornos la instalación **no es automatizable**: el agente debe explicar claramente qué pasos debe completar el usuario manualmente y, una vez conectado el servidor MCP, verificar la sesión real.

## Alcance real en clientes web

- **No automatizable por el agente:** escribir carpetas de Skills en disco, ejecutar `scripts/install.mjs` / `npx skills`, editar configuración MCP o completar el inicio de sesión OAuth en el navegador.
- **Automatizable tras la conexión manual:** leer los Skills adjuntados en el proyecto/chat y verificar el servidor MCP en vivo mediante `get_workspace_info` (**47 herramientas** en catálogo completo y permisos efectivos).

## Descarga e importación manual de paquetes ZIP

Desde [GitHub Releases](https://github.com/bach-e3va/autoeda-agent-kit/releases/latest) (o la sección **Descarga manual de Skills** en https://autoeda.pages.dev/mcp) puedes descargar:

- **Un ZIP por skill:** `https://github.com/bach-e3va/autoeda-agent-kit/releases/latest/download/<skill-id>.zip` (estructura `<skill-id>/SKILL.md`, `AGENTS.md`, `manifest.json` y `references/`).
- **Colección completa:** `https://github.com/bach-e3va/autoeda-agent-kit/releases/latest/download/autoeda-skills-all.zip` (las 10 carpetas de skills completas).
- **Hashes SHA-256:** `https://github.com/bach-e3va/autoeda-agent-kit/releases/latest/download/SHA256SUMS.txt` (`sha256sum -c SHA256SUMS.txt` o `Get-FileHash`).

- **En Claude (web):** para importar skills en formato ZIP utiliza cada `<skill-id>.zip` individual (no `autoeda-skills-all.zip`, ya que el cargador de skills espera una carpeta raíz por skill).
- **En ChatGPT (web):** descomprime el ZIP en local y adjunta `SKILL.md` y sus `references/` en el proyecto o GPT personalizado.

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

## ChatGPT (web)

1. **(Manual / Admin)** Requiere un workspace Business o Enterprise; un administrador debe registrar el conector remoto `https://autoeda-api.bachencode2.workers.dev/mcp`.
2. **(Manual)** Completa el consentimiento OAuth 2.1 cuando se solicite.
3. **(Manual)** Carga los `SKILL.md` y `references/` necesarios de los 10 skills oficiales como conocimiento del proyecto / GPT personalizado.
4. **(Verificación en sesión)** Comprueba la conexión y permisos efectivos mediante `get_workspace_info`.

## Cliente MCP genérico

Requisitos mínimos del cliente:
- Soporte de protocolo **MCP `2026-07-28`** y transporte **Streamable HTTP** (`/mcp`).
- Soporte de **OAuth 2.1 con PKCE `S256`**, **Client ID Metadata Documents (CIMD)** o **Dynamic Client Registration** (`/oauth/register`), y descubrimiento RFC 9728/8414 (`/.well-known/oauth-protected-resource/mcp`).

Si el cliente no dispone de instalador específico, descarga los 10 Skills completos desde [`catalog.json`](../../catalog.json) verificando los hashes SHA-256 declarados antes de usarlos y verifica la sesión con `get_workspace_info`.
