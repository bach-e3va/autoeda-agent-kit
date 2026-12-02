# AGENTS.md — Instrucciones operativas para agentes instaladores

Este archivo gobierna el comportamiento de cualquier agente de IA que utilice `bach-e3va/autoeda-agent-kit` para instalar, actualizar o diagnosticar AutoEDA en nombre de un usuario.

## Procedimiento obligatorio

1. **Leer el [`README.md`](./README.md) completo** antes de ejecutar comandos.
2. **Identificar el cliente y entorno reales** (Antigravity, OpenAI Codex, Claude Code, Cursor, VS Code, OpenCode, Claude web, ChatGPT o cliente genérico; sistema operativo y disponibilidad de herramientas).
3. **Consultar la guía específica del cliente** en [`installers/`](./installers/) antes de editar archivos o invocar CLIs.
4. **Inspeccionar scripts y comandos antes de ejecutarlos.** No ejecutar instaladores remotos no verificados (`curl | bash` / `iwr | iex`) ni omitir la validación SHA-256 de `catalog.json`.
5. **Instalar los Skills completos** (`SKILL.md`, `AGENTS.md`, `manifest.json` y todas las `references/` declaradas). Nunca dejar un Skill parcial.
6. **Configurar el MCP remoto oficial (`https://autoeda-api.bachencode2.workers.dev/mcp`) sin eliminar ni dañar otros servidores MCP.** Crear copia de seguridad antes de modificar archivos existentes. Nunca escribir tokens, cookies ni secretos en configuración.
7. **Solicitar la autorización OAuth 2.1 al usuario** para que inicie sesión con Google y autorice el proyecto/permiso en la UI de AutoEDA.
8. **Verificar la instalación real:** comprobar integridad en disco (`scripts/install.mjs verify`), confirmar los 7 Skills instalados (`autoeda-mcp`, `autoeda-requirements`, `autoeda-architecture`, `autoeda-power`, `autoeda-components`, `autoeda-pin-assignment`, `autoeda-review`) y probar las herramientas MCP (`list_projects`, `agent_permissions`, `list_tasks`, `get_fsd_context` cuando aplique).
9. **Informar resultados reales y comprobados:** distinguir lo verificado en este entorno de lo que requiere acción humana o no aplica al cliente.

## Límites de seguridad y gobernanza

- **Instalar AutoEDA no autoriza modificar proyectos de ingeniería.** No crees ni edites entidades, requisitos, relaciones ni tareas tras instalar salvo que el usuario lo pida explícitamente después de completar OAuth.
- **No sustituyas el MCP remoto por un servidor local** ni accedas directamente a Cloudflare D1.
- **No modifiques permisos de proyectos** ni intentes aprobar propuestas o baselines FSD.
- **Si un paso falla**, detén la operación afectada, conserva los respaldos y explica exactamente qué falló y cómo resolverlo.
