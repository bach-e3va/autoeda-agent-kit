# Clientes Web (Claude, ChatGPT) y MCP Genéricos

Los clientes web no disponen de sistema de archivos local ni CLI para instalar carpetas de Skills en disco.

## Claude (web)

1. Abre **Customize > Connectors** y añade un conector remoto con URL:
   `https://autoeda-api.bachencode2.workers.dev/mcp`
2. Completa el flujo OAuth 2.1 con tu cuenta de Google en AutoEDA.
3. Adjunta en el Proyecto o conversación de tu agente los archivos `SKILL.md` (y sus `references/`) de `skills/` según tu flujo:
   - `autoeda-mcp` (conexión remota MCP y permisos)
   - `autoeda-requirements` (`system_definition`, requisitos y FSD)
   - `autoeda-architecture`, `autoeda-power`, `autoeda-components`, `autoeda-pin-assignment` (modelado y diseño electrónico)
   - `autoeda-review` (auditorías y revisión de compuerta)

## ChatGPT (web)

1. Requiere un workspace Business o Enterprise; un administrador debe registrar el conector remoto `https://autoeda-api.bachencode2.workers.dev/mcp`.
2. Completa el consentimiento OAuth 2.1 cuando se solicite.
3. Adjunta `skills/autoeda-requirements/SKILL.md` (y sus referencias) como conocimiento del proyecto / GPT personalizado.

## Cliente MCP genérico

Requisitos mínimos del cliente:
- Soporte de protocolo **MCP `2026-07-28`** y transporte **Streamable HTTP** (`/mcp`).
- Soporte de **OAuth 2.1 con PKCE `S256`**, **Client ID Metadata Documents (CIMD)** o **Dynamic Client Registration** (`/oauth/register`), y descubrimiento RFC 9728/8414 (`/.well-known/oauth-protected-resource/mcp`).

Descarga los Skills completos desde `catalog.json` verificando los hashes SHA-256 declarados antes de usarlos.
