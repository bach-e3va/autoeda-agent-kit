# AutoEDA Agent Kit

Distribución oficial, instalador y catálogo versionado de **Agent Skills** y configuración **MCP remota** para conectar cualquier agente de IA compatible con **AutoEDA**.

- **Aplicación web:** https://autoeda.pages.dev
- **Página de instalación MCP:** https://autoeda.pages.dev/mcp
- **Guía y autorización del Integration Bridge:** https://autoeda.pages.dev/bridge
- **Servidor MCP remoto oficial:** `https://autoeda-api.bachencode2.workers.dev/mcp`
- **Protocolo y transporte:** MCP `2026-07-28` · Streamable HTTP · OAuth 2.1 con PKCE (`S256`), Client ID Metadata Documents (CIMD) y Dynamic Client Registration (DCR)
- **Versión del Agent Kit:** `1.2.0`

---

## Instrucción única para entregar a tu agente

Copia y pega este texto tal cual en tu cliente de IA:

```text
Usa el repositorio https://github.com/bach-e3va/autoeda-agent-kit para instalar AutoEDA y configurar todo lo necesario para trabajar con sus herramientas.
```

> **Intervención humana obligatoria:** El agente automatiza la instalación de Skills y la configuración del MCP remoto, pero **solo tú** puedes iniciar sesión con Google, completar la autorización OAuth 2.1 y aprobar las confirmaciones de seguridad de tu cliente.

---

## Qué obtiene el agente al instalar AutoEDA

1. **Skills oficiales completos (estándar [Agent Skills](https://agentskills.io/)):**
   - **`autoeda-mcp` (`1.4.0`)**: conexión segura al MCP remoto (`MCP 2026-07-28`, OAuth 2.1 CIMD + DCR), reglas por cliente, verificación de herramientas y gobernanza.
   - **`autoeda-requirements` (`1.2.0`)**: metodología completa de definición de producto (`system_definition`), entrevista continua, calidad (`REQ-Q001..REQ-Q014`), trazabilidad, evaluación de riesgos FMEA y FSD (`references/` incluidas).
   - **`autoeda-architecture` (`1.1.0`)**: modelado de arquitectura electrónica, bloques funcionales, puertos, buses/ICD, traducción de nivel y verificaciones ERC (`ARC-001..ARC-013`).
   - **`autoeda-power` (`1.0.0`)**: árboles de alimentación, fuentes, reguladores, perfiles de carga, eficiencia/disipación térmica, secuenciación y comprobaciones `PWR-001..PWR-022`.
   - **`autoeda-components` (`1.1.0`)**: catálogo electrónico, ActiveBOM/AML, ciclo de vida/NRND, derating eléctrico/térmico y proveedores.
   - **`autoeda-pin-assignment` (`1.1.0`)**: investigación de pines en datasheets oficiales, instancias físicas, señales, matriz de pines (`PIN-001..PIN-018`) y sincronización CAD (KiCad / EasyEDA).
   - **`autoeda-cad` (`1.1.0`)**: hojas esquemáticas, símbolos con UID persistente (`AutoEDA_InstanceId`), redes, especificaciones PCB, reglas `CAD-001..CAD-015` y reportes ERC/DRC externos.
   - **`autoeda-firmware` (`1.1.0`)**: arquitectura de firmware embebido, contratos HW-FW (`autoeda_board_pins.h`), parsers ESP-IDF, reglas `FW-001..FW-016` y registro de build runs.
   - **`autoeda-review` (`1.1.0`)**: revisiones independientes de compuerta inter-módulo (requisitos, arquitectura, alimentación, componentes, pinout, riesgos, CAD, firmware y documentación).
2. **Conexión al servidor MCP remoto (`https://autoeda-api.bachencode2.workers.dev/mcp`):**
   - **66 herramientas MCP** oficiales de AutoEDA (protocolo `2026-07-28`, `@modelcontextprotocol/server`, salidas estructuradas con `outputSchema` y paginación/resúmenes) sobre Cloudflare Workers + D1.
   - **No** instala ni ejecuta ningún servidor MCP local ni da acceso directo a la base de datos.
3. **AutoEDA Integration Bridge local ([`bridge/README.md`](./bridge/README.md)):**
   - Ejecutable autocontenido en [`bridge/autoeda-bridge.mjs`](./bridge/autoeda-bridge.mjs) (requiere únicamente **Node.js ≥ 22**, sin `npm install`) para conectar carpetas locales de **KiCad** (`kicad-cli`), la extensión WebSocket de **EasyEDA Pro** y proyectos locales de **ESP-IDF** sin sobrescribir archivos modificados manualmente (`409 LOCAL_DIRTY`).
   - Guía y autorización de sesión revocable en https://autoeda.pages.dev/bridge.

---

## Matriz de compatibilidad

| Cliente | MCP remoto (Streamable HTTP + OAuth 2.1) | Agent Skills | Mecanismo recomendado | Estado de validación |
|---|---|---|---|---|
| **Google Antigravity** | Soportado | `~/.gemini/config/skills/` · `.agents/skills/` · plugin | `npx skills` / `install.mjs` + `agy mcp add` | **Probado en cliente real** (Windows 11) |
| **OpenAI Codex** | Soportado (`codex mcp login`) | `~/.agents/skills/` · `.agents/skills/` · `~/.codex/skills/` | `npx skills` / `install.mjs` + `codex mcp add` | **Implementado y probado en perfil aislado** + CLI verificado |
| **Claude Code** | Soportado (`/mcp`) | `~/.claude/skills/` · `.claude/skills/` | `npx skills` / `install.mjs` + `claude mcp add` | **Implementado y probado en perfil aislado** + CLI verificado |
| **Cursor** | Soportado | `~/.cursor/skills/` · `.cursor/skills/` · `.agents/skills/` | `npx skills` / `install.mjs` + deep link o JSON merge | **Implementado y probado en perfil aislado** + docs oficiales |
| **Visual Studio Code** | Soportado | `~/.copilot/skills/` · `.github/skills/` · `.agents/skills/` | `npx skills` / `install.mjs` + `.vscode/mcp.json` | **Implementado y probado en perfil aislado** + docs oficiales |
| **OpenCode** | Soportado (`opencode mcp auth`) | `~/.config/opencode/skills/` · `.opencode/skills/` · `.agents/skills/` | `npx skills` / `install.mjs` + `opencode mcp add` | **Implementado y probado en perfil aislado** + CLI verificado |
| **Claude (web)** | Conector remoto URL | Sin sistema de archivos local | Conector web + adjuntar `SKILL.md` y `references/` | **Validado documentalmente / Manual Web** |
| **ChatGPT (web)** | Conector Workspace (Business/Enterprise) | Sin sistema de archivos local | Conector admin + instrucciones/adjuntos | **Validado documentalmente / Manual Web** |
| **Cliente MCP genérico** | Requiere Streamable HTTP + OAuth 2.1 | Según cliente | Endpoint + descarga desde `catalog.json` | **Validado documentalmente** |

---

## Procedimiento para el agente instalador (9 pasos)

Si eres un agente ejecutando la instalación, sigue exactamente este orden (ver también [`AGENTS.md`](./AGENTS.md)):

1. **Identifica el cliente y entorno:** detecta si corres en Antigravity, Codex, Claude Code, Cursor, VS Code, OpenCode, Claude web, ChatGPT o cliente genérico; comprueba OS (`win32`, `darwin`, `linux`), disponibilidad de `node`/`npx` y permisos de escritura.
2. **Inspecciona antes de ejecutar:** si clonas o descargas `autoeda-agent-kit`, revisa `catalog.json` y `scripts/install.mjs` antes de ejecutarlos.
3. **Valida integridad y compatibilidad:** comprueba que el kit cumple `node scripts/validate.mjs` (todos los hashes SHA-256 y manifiestos coinciden).
4. **Instala los Skills completos (incluyendo `AGENTS.md`, `manifest.json` y `references/`):**
   - **Opción estándar multi-cliente (`npx skills`):**
     ```bash
     npx --yes skills@latest add bach-e3va/autoeda-agent-kit --copy -g -y
     ```
     *(Usa `--copy` en Windows para evitar problemas de symlinks; usa `--skill autoeda-mcp` si solo deseas instalar un skill individual; omite `-g` para instalar en el workspace `.agents/skills/`).*
   - **Opción con instalador verificado de AutoEDA (`scripts/install.mjs`):**
     ```bash
     node scripts/install.mjs install --client <cliente>
     ```
     Para instalar un skill individual:
     ```bash
     node scripts/install.mjs install --client <cliente> --skills autoeda-mcp
     ```
   - **Opción plugin nativo en Antigravity:**
     ```bash
     node scripts/install.mjs install --client antigravity --plugin
     ```
   - **Clientes web sin disco local (Claude web / ChatGPT):** no intentes escribir archivos locales; guía al usuario usando [`installers/web-and-generic/README.md`](./installers/web-and-generic/README.md).
5. **Configura el servidor MCP remoto sin borrar servidores previos:**
   - Usa el CLI oficial del cliente si está disponible (`agy mcp add`, `codex mcp add`, `claude mcp add`, `opencode mcp add`), o fusiona únicamente la entrada `autoeda` mediante `node scripts/install.mjs install --client <cliente> --mcp-only`.
   - **Nunca** sobrescribas el archivo entero borrando otros servidores MCP ni escribas tokens o secretos en disco.
6. **Solicita la autorización OAuth 2.1 al usuario:**
   - Inicia el flujo OAuth del cliente (por ejemplo: **Authenticate** en Antigravity, `/mcp` en Claude Code, `codex mcp login autoeda` en Codex, `opencode mcp auth autoeda` en OpenCode).
   - Pide al usuario que inicie sesión con Google en AutoEDA y autorice el proyecto y nivel de permiso (recomendado inicial: `propose`).
7. **Verifica la instalación real y la conexión MCP:**
   - Ejecuta `node scripts/install.mjs verify --client <cliente>` para verificar hashes de Skills y configuración MCP.
   - Invoca las herramientas MCP reales:
     - `list_projects`
     - `agent_permissions`
     - `list_tasks` (`onlyMine: true`)
     - `get_fsd_context` / `check_fsd_readiness` (si hay proyecto autorizado para definición de producto)
8. **Confirma qué Skills están disponibles:** comprueba que los 9 Skills oficiales (`autoeda-mcp`, `autoeda-requirements`, `autoeda-architecture`, `autoeda-power`, `autoeda-components`, `autoeda-pin-assignment`, `autoeda-cad`, `autoeda-firmware`, `autoeda-review`) y sus archivos `references/` son legibles en la ruta del cliente.
9. **Informa al usuario el resultado real:** enumera únicamente lo verificado, el proyecto/permiso autorizado y cualquier acción pendiente del usuario.

> **Nota crítica:** Instalar AutoEDA **no** otorga permiso para modificar proyectos. No modifiques entidades, tareas ni permisos de proyecto por iniciativa propia durante la instalación.

---

## AutoEDA Integration Bridge local (KiCad, EasyEDA Pro y ESP-IDF)

Si además del agente MCP deseas sincronizar archivos directamente desde tu estación de trabajo (KiCad local con `kicad-cli`, extensión de EasyEDA Pro por WebSocket `127.0.0.1` o metadatos/GPIO de un proyecto ESP-IDF), usa el ejecutable incluido en `bridge/autoeda-bridge.mjs`:

```bash
node bridge/autoeda-bridge.mjs login
node bridge/autoeda-bridge.mjs link --project <PROJECT_ID> --domain cad --tool kicad --dir ./hardware
node bridge/autoeda-bridge.mjs export --dir ./hardware
node bridge/autoeda-bridge.mjs sync --dir ./hardware
```

Consulta la documentación completa en [`bridge/README.md`](./bridge/README.md) y autoriza tu estación desde [`https://autoeda.pages.dev/bridge`](https://autoeda.pages.dev/bridge).

---

## Guías específicas por cliente

- [Google Antigravity](./installers/antigravity/README.md)
- [OpenAI Codex](./installers/codex/README.md)
- [Claude Code](./installers/claude-code/README.md)
- [Cursor](./installers/cursor/README.md)
- [Visual Studio Code](./installers/vscode/README.md)
- [OpenCode](./installers/opencode/README.md)
- [Clientes Web (Claude, ChatGPT) y MCP Genéricos](./installers/web-and-generic/README.md)

---

## Actualización, verificación, reversión y desinstalación

Con `scripts/install.mjs` (o `npx skills`):

```bash
# Ver estado de instalación y hashes
node scripts/install.mjs status --client <cliente>

# Verificar integridad SHA-256 + configuración MCP + salud HTTP del endpoint remoto
node scripts/install.mjs verify --client <cliente> --check-remote

# Actualizar a una nueva versión (preserva configuración MCP y detecta archivos modificados localmente)
node scripts/install.mjs update --client <cliente>

# Revertir a la versión anterior guardada en .autoeda-backup/
node scripts/install.mjs rollback --client <cliente>

# Desinstalar únicamente los archivos y entrada MCP gestionados por AutoEDA
node scripts/install.mjs uninstall --client <cliente>
```

---

## Diagnóstico de errores comunes

| Síntoma / Error | Causa probable | Solución |
|---|---|---|
| OAuth cancelado (`access_denied`) | El usuario cerró o canceló el consentimiento en `/connections` | Reintenta el login OAuth del cliente (`Authenticate`, `/mcp`, `codex mcp login autoeda`) y completa la autorización en el navegador. |
| `401 Unauthorized` con `WWW-Authenticate` al hacer `curl` a `/mcp` | Comportamiento normal sin token Bearer | El servidor MCP remoto está vivo y protegido por OAuth 2.1. Completa la autenticación desde tu cliente MCP. |
| MCP sin conexión / timeout | Sin red o URL mal escrita | Verifica conectividad HTTPS a `https://autoeda-api.bachencode2.workers.dev/mcp` y ejecuta `node scripts/install.mjs verify --check-remote`. |
| Skill incompleto o faltan `references/` | Se copió solo `SKILL.md` manualmente | Reinstala con `npx --yes skills@latest add bach-e3va/autoeda-agent-kit --copy -g -y` o `node scripts/install.mjs install --force`. |
| `HASH_MISMATCH` en `validate` o `install` | Archivo alterado o descarga corrupta | No instales archivos corruptos; vuelve a descargar desde el tag oficial en GitHub Releases y ejecuta `node scripts/validate.mjs`. |
| `INCOMPATIBLE_MCP_VERSION` | El servidor MCP es anterior a `mcpMinVersion` del Skill | Usa la versión del Agent Kit compatible con el servidor o actualiza el backend de AutoEDA. |
| `INVALID_MCP_CONFIG` | El JSON o TOML previo del usuario tiene errores de sintaxis | El instalador se detiene sin sobrescribir. Corrige el archivo manualmente y vuelve a ejecutar `install`. |
| `LOCAL_MODIFICATIONS_DETECTED` al actualizar | Editaste localmente un archivo de skill gestionado por AutoEDA | Revisa tus cambios; usa `--force` si deseas sobrescribirlos o `rollback` tras actualizar si necesitas recuperar el respaldo. |
| Cliente sin Node.js (`node` no encontrado) | Entorno mínimo sin runtime Node.js | Usa el CLI nativo del cliente (`agy mcp add`, `claude mcp add`, `codex mcp add`, `opencode mcp add`), copia las carpetas de `skills/` manualmente o usa el deep link de Cursor/VS Code desde https://autoeda.pages.dev/mcp. |
| Permiso insuficiente en AutoEDA (`read` en vez de `propose`/`edit`) | Autorización de solo lectura en el proyecto | Pide al propietario del proyecto ajustar el permiso del agente en AutoEDA (`Proyecto > Agentes IA`). Nunca intentes elevar permisos desde el cliente. |
| Token OAuth mostrado con fecha `1970-01-21` en OpenCode | Peculiaridad visual de OpenCode al interpretar `expires_in` (`86400` s, RFC 6749 estándar) como milisegundos | No es un error del servidor MCP; si el token vence tras 24 h o falla con `401`, ejecuta `opencode mcp auth autoeda`. |

---

## Documentación para desarrolladores

- [Cómo desarrollar, validar y publicar nuevos Skills](./docs/DEVELOPING_SKILLS.md)
- [Catálogo versionado (`catalog.json`)](./catalog.json)
- [Historial de cambios (`CHANGELOG.md`)](./CHANGELOG.md)
