# Clientes Web (Claude, ChatGPT) y MCP Genéricos

Los clientes web no disponen de sistema de archivos local ni CLI para instalar carpetas de Skills en disco.

## Claude (web)

1. Abre **Customize > Connectors** y añade un conector remoto con URL:
   `https://autoeda-api.bachencode2.workers.dev/mcp`
2. Completa el flujo OAuth 2.1 con tu cuenta de Google en AutoEDA.
3. Para ingeniería de requisitos, `system_definition` y FSD, adjunta en el Proyecto de Claude o conversación:
   - `skills/autoeda-requirements/SKILL.md`
   - Los archivos de `skills/autoeda-requirements/references/` que apliquen a tu etapa.

## ChatGPT (web)

1. Requiere un workspace Business o Enterprise; un administrador debe registrar el conector remoto `https://autoeda-api.bachencode2.workers.dev/mcp`.
2. Completa el consentimiento OAuth 2.1 cuando se solicite.
3. Adjunta `skills/autoeda-requirements/SKILL.md` (y sus referencias) como conocimiento del proyecto / GPT personalizado.

## Cliente MCP genérico

Requisitos mínimos del cliente:
- Soporte de transporte **Streamable HTTP** (`/mcp`).
- Soporte de **OAuth 2.1 con PKCE `S256`** y **Dynamic Client Registration** (`/oauth/register`) o descubrimiento RFC 9728/8414 (`/.well-known/oauth-protected-resource/mcp`).

Descarga los Skills completos desde `catalog.json` verificando los hashes SHA-256 declarados antes de usarlos.
