# AGENTS.md — Procedimiento autónomo oficial de instalación, actualización y reparación

Este archivo define el contrato operativo obligatorio para cualquier agente de IA que utilice `bach-e3va/autoeda-agent-kit` en nombre de un usuario.

## Instrucción universal oficial

> Usa el repositorio oficial https://github.com/bach-e3va/autoeda-agent-kit para instalar, actualizar o reparar tu conexión con AutoEDA. Detecta tu entorno, sigue las instrucciones oficiales del Agent Kit, instala los skills compatibles, configura una única conexión y verifica la lectura con get_workspace_info sin modificar proyectos. En escritorio usa el instalador unificado, conserva la configuración anterior hasta comprobar el acceso y pide una sola aprobación en Conexiones si hace falta. Incluye archivos locales únicamente si pedí esa integración. Ejecuta autónomamente todo lo posible y solicita mi intervención únicamente cuando sea imprescindible.

## Procedimiento autónomo obligatorio (15 pasos)

1. **Detectar el entorno real:** identifica cliente efectivo (Google Antigravity, OpenAI Codex, Claude Code, Cursor, VS Code, OpenCode, Claude web, Google Gemini web/móvil, ChatGPT web/móvil o cliente MCP genérico), sistema operativo (`win32`, `darwin`, `linux`), directorio de usuario (`$HOME` / `%USERPROFILE%`), workspace efectivo y disponibilidad de `node`, `git` y CLI del cliente (`agy`, `codex`, `claude`, `opencode`, `gemini`).
2. **Consultar la guía específica del cliente:** lee [`README.md`](./README.md), [`catalog.json`](./catalog.json) y la guía correspondiente en [`installers/`](./installers/) antes de modificar archivos o invocar CLIs. En entornos web sin acceso a disco ni CLI, indica expresamente qué pasos son manuales y no simules instalaciones locales.
3. **Obtener la versión oficial compatible del Agent Kit:** usa el checkout/tag oficial vigente compatible con el servidor MCP remoto (`https://autoeda-api.bachencode2.workers.dev/mcp`) e inspecciona `scripts/install.mjs` y `catalog.json` antes de ejecutar nada; ejecuta `node scripts/validate.mjs` cuando trabajes sobre el checkout completo.
4. **Detectar instalaciones existentes y clasificar la operación:** distingue **instalación nueva**, **actualización** (versión anterior gestionada o no gestionada) o **reparación** (archivos faltantes, hashes corruptos, duplicados activos o configuración MCP rota/obsoleta).
5. **Inspeccionar el estado e integridad previos:** ejecuta `node scripts/install.mjs status --client <cliente> [--plugin|--scope workspace] --json` y comprueba rutas globales, de plugin y de workspace, así como modificaciones locales personalizadas.
6. **Instalar o actualizar los 10 skills completos mediante el instalador oficial (cuando el cliente sea compatible):** conserva `SKILL.md`, `AGENTS.md`, `manifest.json` y todas las `references/` de:
   - `autoeda-mcp`
   - `autoeda-workflow`
   - `autoeda-requirements`
   - `autoeda-architecture`
   - `autoeda-power`
   - `autoeda-components`
   - `autoeda-pin-assignment`
   - `autoeda-cad`
   - `autoeda-firmware`
   - `autoeda-review`
7. **Detectar versiones obsoletas y duplicados activos:** mantén un **único método efectivo** de instalación para el cliente actual (por ejemplo, en Antigravity: plugin nativo `--plugin`, global o `--scope workspace`, nunca copias activas superpuestas).
8. **Respaldar antes de reemplazar:** crea respaldo previo de archivos modificados, copias obsoletas o configuraciones MCP antes de actualizar; retira copias obsoletas o duplicadas de las rutas activas del cliente actual **sin eliminar instalaciones usadas por otros agentes** (por ejemplo, no borres `~/.agents/skills/` usado por Codex al limpiar Antigravity).
9. **Conectar una sola entrada AutoEDA.** En escritorio usa el instalador oficial de cada cliente. Conserva una conexión remota válida y usa `--unified` para migrarla cuando corresponda. El instalador comprueba el acceso antes de cambiar la configuración. Para web usa el endpoint remoto. No copies credenciales de otros clientes.
10. **Conservar otros servidores, plugins y skills:** preserva intactos todos los demás servidores MCP, plugins, skills ajenos a AutoEDA y personalizaciones locales documentadas.
11. **Reutilizar OAuth 2.1 válido o iniciar autenticación cuando sea necesario:** si la autorización OAuth 2.1 existente sigue operativa, reutilízala sin forzar reautenticación innecesaria; solo solicita intervención humana en el navegador cuando falte autorización o haya expirado/fallado.
12. **Verificar integridad SHA-256, servidor y compatibilidad:** ejecuta `node scripts/install.mjs verify --client <cliente> [--plugin|--scope workspace] --check-remote --json` (y `agy plugin validate --strict` cuando aplique plugin nativo de Antigravity) confirmando hashes SHA-256, disponibilidad del servidor remoto y compatibilidad `mcpVersion >= mcpMinVersion`.
13. **Verificar las herramientas realmente disponibles en la sesión autenticada:** comprueba que la sesión expone el catálogo completo vigente (**51 herramientas** en MCP v3: `21` READ / `19` WRITE / `11` COMPUTE, salvo que el usuario eligiera un `?toolset=` reducido). No confundas el endpoint de configuración `/api/v1/mcp/setup` con el catálogo en caché de la sesión del cliente.
14. **Comprobar permisos efectivos con `get_workspace_info`:** invoca `get_workspace_info` (en 1 sola llamada) para confirmar conexión, versión real del servidor, identidad del agente, proyectos autorizados y permiso efectivo (`read`, `propose` o `edit`). Usa exclusivamente las herramientas del catálogo v3 vigente (`get_workspace_info`, `get_entities`, `get_tasks`, `get_requirements_context`, `mutate_project`, `create_proposal`, `manage_task`), nunca herramientas retiradas de versiones 1.x/2.x.
15. **Entregar un resumen claro y sin jerga técnica innecesaria:** informa al usuario en pocas líneas únicamente resultados comprobados y la acción humana imprescindible (si aplica): estado de instalación/actualización (kit y 10 skills), conexión y permiso efectivo (`read` / `propose` / `edit`), y si debe completar OAuth en el navegador o reiniciar el cliente. Incluye hashes SHA-256, rutas exactas o diagnóstico detallado solo si ocurre un fallo o el usuario lo solicita.

## Reinicio del cliente y continuación sin reinstalar

Si tras instalar o actualizar el cliente conserva en caché un catálogo MCP anterior (por ejemplo, herramientas retiradas o un conteo distinto de 51) o skills de una sesión previa:

1. **No** reinstales repetidamente los skills ni alteres el servidor remoto para combatir la caché del cliente.
2. Solicita al usuario **reiniciar completamente la aplicación** y abrir una **sesión nueva**.
3. Entrega esta instrucción breve de continuación para la nueva sesión:

```text
AutoEDA ya está instalado y actualizado. Sin reinstalar skills ni modificar proyectos, verifica en esta nueva sesión el catálogo MCP efectivo (51 herramientas), la versión del servidor y los permisos reales con get_workspace_info, e informa el resultado.
```

## Límites de seguridad y gobernanza

- **No modificar proyectos de ingeniería durante este procedimiento:** instalar, actualizar o reparar AutoEDA no autoriza crear, editar ni eliminar entidades, requisitos, relaciones, propuestas o tareas.
- **No sustituir el MCP remoto autoritativo ni acceder directamente a Cloudflare D1:** el proceso de escritorio `bridge/autoeda-bridge.mjs mcp-local` está permitido para cómputo local en escritorio (`authoritative: false`, mismo OAuth del agente, `abridge_*` reservado para archivos), pero los hitos y compuertas de ingeniería se confirman siempre en AutoEDA remoto.
- **No aprobar propuestas, líneas base FSD, PDR o CDR, revisiones de pinout ni exenciones, ni autoasignar tareas** (`manage_task` con `action: "suggest"` únicamente sugiere).
- **Reservar las firmas a personas autorizadas.** En campañas EVT, DVT y PVT, usa `get_campaign_status` para consultar evidencias y `prepare_campaign` solo para borradores u observaciones autorizadas. Nunca cierres una fase ni firmes la liberación de un lote G4/SPL.2.
- **Si un paso falla**, detén la operación afectada, conserva los respaldos y explica exactamente qué falló y qué acción mínima se requiere.
