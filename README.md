# AutoEDA Agent Kit

### Conectar el escritorio

Desde la copia verificada del kit, ejecuta `node scripts/install.mjs install --client codex` o indica el cliente correspondiente. El instalador prepara una sola entrada y verifica la lectura antes de cambiar la configuración. Usa `--unified` para migrar una entrada remota, o `--remote` para una instalación remota. Las entradas personalizadas se conservan.

Si falta autorización, revisa Conexiones desde la cuenta propietaria. Puedes abrir el enlace, escanear el QR o introducir el código. Con `--email` la solicitud también aparece en la aplicación. Solo para archivos locales añade, por ejemplo, `--tools kicad --dir ./hardware --operations export`. La búsqueda en `--search-dir` requiere una acción del propietario. Ninguna carpeta queda seleccionada por defecto.

Distribución oficial, instalador verificado y catálogo SHA-256 de **Agent Skills** y configuración **MCP remota** para conectar clientes de IA compatibles con **AutoEDA** (fuente canónica de versiones y hashes en [`catalog.json`](./catalog.json)).

- **Aplicación web:** https://autoeda.pages.dev
- **Página de instalación MCP:** https://autoeda.pages.dev/mcp
- **Guía y autorización del Integration Bridge:** https://autoeda.pages.dev/bridge
- **Servidor MCP remoto oficial:** `https://autoeda-api.bachencode2.workers.dev/mcp`
- **Protocolo y transporte:** MCP `2026-07-28` · Streamable HTTP · OAuth 2.1 con PKCE (`S256`), Client ID Metadata Documents (CIMD) y Dynamic Client Registration (DCR)
- **Catálogo MCP vigente (v3):** **51 herramientas** (`21` READ · `19` WRITE · `11` COMPUTE) y **10 Skills oficiales** (ver versiones exactas en [`catalog.json`](./catalog.json))
- **Verificación de hardware**. Consulta `get_pdr_readiness` y `get_cdr_readiness` antes de fabricar. Usa `render_document` con `kind: "vcrm"` para exportar la matriz de verificación y `get_campaign_status` para consultar campañas EVT, DVT o PVT. Con autorización, `prepare_campaign` permite preparar borradores o registrar observaciones. El cierre de fase y la liberación del lote requieren firma humana.

---

## Instrucción universal oficial para tu agente

Copia y entrega esta única instrucción tal cual en tu cliente de IA para instalar, actualizar o reparar AutoEDA:

```text
Usa el repositorio oficial https://github.com/bach-e3va/autoeda-agent-kit para instalar, actualizar o reparar tu conexión con AutoEDA. Detecta tu entorno, sigue las instrucciones oficiales del Agent Kit, instala los skills compatibles, configura una única conexión y verifica la lectura con get_workspace_info sin modificar proyectos. En escritorio usa el instalador unificado, conserva la configuración anterior hasta comprobar el acceso y pide una sola aprobación en Conexiones si hace falta. Incluye archivos locales únicamente si pedí esa integración. Ejecuta autónomamente todo lo posible y solicita mi intervención únicamente cuando sea imprescindible.
```

> **Intervención humana imprescindible:** El agente automatiza la detección, respaldo, instalación de Skills, configuración MCP y verificación cuando el entorno lo permite, pero **solo tú** puedes iniciar sesión con Google, completar el consentimiento OAuth 2.1 en el navegador, aprobar permisos en `/connections` o reiniciar el cliente si su caché conserva un catálogo previo.

---

## Qué incluye el Agent Kit

1. **10 Skills oficiales completos (estándar [Agent Skills](https://agentskills.io/), con `SKILL.md`, `AGENTS.md`, `manifest.json` y `references/`):**
   - `autoeda-mcp`: conexión remota MCP v3 (`?toolset=inspect` / perfiles de dominio, separación READ/WRITE/COMPUTE, DAG incremental, `mcp-local` opcional e idempotencia), gobernanza y recuperación ante errores.
   - `autoeda-workflow`: coordinación metodológica transversal (triaje de intención, red no lineal de dependencias, continuidad multiagente en D1, autonomía/gobernanza, validación/iteración y eficiencia operativa).
   - `autoeda-requirements`: definición de producto (`system_definition`), entrevista continua, calidad (`REQ-Q001..REQ-Q020`), trazabilidad, evaluación FMEA y FSD (con 8 Domain Packs en `references/domains/`).
   - `autoeda-architecture`: arquitectura electrónica, bloques funcionales, puertos, buses/ICD, traducción de nivel y verificaciones ERC (`ARC-001..ARC-023`).
   - `autoeda-power`: árboles de alimentación, fuentes, reguladores, perfiles de carga, batería/térmica JEDEC/$\Psi_{JT}$, secuenciación y comprobaciones `PWR-001..PWR-036`.
   - `autoeda-components`: selección electrónica, ActiveBOM/AML, ciclo de vida/NRND, derating eléctrico/térmico (ROC vs. AMR) y snapshots de proveedores.
   - `autoeda-pin-assignment`: investigación de pines en datasheets oficiales, instancias físicas, señales, matriz de pines (`PIN-001..PIN-026`, `pin-rules-2.4.0`), CSP tetravaluado y sincronización CAD.
   - `autoeda-cad`: hojas esquemáticas, símbolos con UID persistente (`AutoEDA_InstanceId`), redes, especificaciones PCB, reglas `CAD-001..CAD-015` y reportes ERC/DRC externos.
   - `autoeda-firmware`: arquitectura de firmware embebido, contratos HW-FW v2, parsers ESP-IDF, reglas `FW-001..FW-016` y registro de build runs.
   - `autoeda-review`: revisiones independientes de compuerta inter-módulo (`XMOD-001..XMOD-017` + `XMOD-PIN-BOM`, Action Priority AIAG-VDA y cobertura ortogonal).
2. **Conexión al servidor MCP remoto (`https://autoeda-api.bachencode2.workers.dev/mcp`):**
   - **51 herramientas MCP** oficiales (`21 READ / 19 WRITE / 11 COMPUTE`) sobre Cloudflare Workers + D1, con arranque unificado mediante `get_workspace_info`, perfil ligero `?toolset=inspect` (7 herramientas READ), perfiles por dominio, mutaciones atómicas (`mutate_project`), propuestas (`create_proposal`) y tareas (`manage_task`).
   - Es la única fuente autoritativa y no otorga acceso directo a D1.
3. **AutoEDA Integration Bridge local ([`bridge/README.md`](./bridge/README.md)):**
   - Ejecutable autocontenido en [`bridge/autoeda-bridge.mjs`](./bridge/autoeda-bridge.mjs) (requiere **Node.js ≥ 22**, sin `npm install`) para conectar carpetas locales de **KiCad**, la extensión de **EasyEDA Pro**, proyectos **ESP-IDF** (`409 LOCAL_DIRTY`) y el modo opcional de cómputo local en escritorio `autoeda-bridge mcp-local` (`stdio`, `authoritative: false`).

---

## Matriz de compatibilidad real por cliente

| Cliente | Automatización local (Skills + MCP) | Rutas de Skills / Config MCP | Particularidades y límites reales |
|---|---|---|---|
| **Google Antigravity** | **Completa** (`install.mjs` + `agy`) | `~/.gemini/config/plugins/autoeda/skills/` (`--plugin`) · `~/.gemini/config/skills/` · `.agents/skills/` · `~/.gemini/config/mcp_config.json` | Mantén un único método activo sin duplicados; puede requerir reinicio completo para refrescar catálogo MCP en caché. |
| **OpenAI Codex** | **Completa** (`install.mjs` + `codex`) | `~/.agents/skills/` · `.agents/skills/` · `~/.codex/skills/` · `~/.codex/config.toml` / `.codex/config.toml` | `codex mcp login autoeda` completa OAuth; sesiones antiguas pueden retener un catálogo previo (abrir sesión nueva o reiniciar). |
| **Claude Code** | **Completa** (`install.mjs` + `claude`) | `~/.claude/skills/` · `.claude/skills/` · `~/.claude.json` / `.mcp.json` | Tras `claude mcp add --transport http`, ejecuta `/mcp` para autorizar OAuth en el navegador. |
| **Cursor** | **Completa** (`install.mjs` / 1-clic) | `~/.cursor/skills/` · `.cursor/skills/` · `~/.agents/skills/` · `~/.cursor/mcp.json` | Soporta enlace 1-clic o fusión JSON sin tokens estáticos. |
| **Visual Studio Code** | **Completa** (`install.mjs` / 1-clic) | `~/.copilot/skills/` · `.github/skills/` · `~/.agents/skills/` · `.vscode/mcp.json` | Scope por defecto `workspace`; VS Code solicita confirmar confianza del servidor. |
| **OpenCode** | **Completa** (`install.mjs` + `opencode`) | `~/.config/opencode/skills/` · `.opencode/skills/` · `~/.agents/skills/` · `opencode.jsonc` / `opencode.json` | Soporta JSONC y formato legacy `mcp.autoeda`; usar `opencode mcp auth autoeda` para OAuth. |
| **Claude (web / móvil)** | **No automatizable (Manual)** | Conector remoto en **Customize > Connectors** + adjuntos en chat/proyecto | Sin acceso a disco ni CLI; el usuario agrega URL, completa OAuth y adjunta `SKILL.md` / `references/`. |
| **Google Gemini (web / móvil)** | **No automatizable (Manual)** | **Settings > Connected Apps** (MCP) + **More > Customize > Skills** | Se configura manualmente en `gemini.google.com` y se sincroniza automáticamente con la app móvil de Gemini en la misma cuenta. (Gemini CLI usa `~/.gemini/settings.json` y `~/.gemini/skills/`.) |
| **ChatGPT (web / móvil)** | **No automatizable (Manual)** | **Settings > Security (Developer Mode)** > **Apps / Connectors** + Project / Custom GPT | Se configura manualmente en `chatgpt.com` y queda disponible en la cuenta en web y móvil (las escrituras en Developer Mode dependen del plan y versión móvil). |
| **Cliente MCP genérico** | **Manual / según cliente** | Descarga desde `catalog.json` + Streamable HTTP + OAuth 2.1 | Verificar manualmente PKCE `S256`, CIMD/DCR y hashes SHA-256. |

---

## Procedimiento para el agente

El procedimiento completo paso a paso (15 pasos, respaldo, detección de duplicados, preservación de otros clientes/servidores, verificación con `get_workspace_info` e instrucción de continuación tras reinicio) está centralizado en [`AGENTS.md`](./AGENTS.md).

Resumen de comandos oficiales (`scripts/install.mjs`):

```bash
# 1. Validar integridad del kit clonado
node scripts/validate.mjs

# 2. Inspeccionar estado y duplicados (añadir --plugin o --scope workspace según corresponda)
node scripts/install.mjs status --client <cliente> --json

# 3. Instalar o actualizar conservando respaldos y otros servidores MCP
node scripts/install.mjs install --client <cliente>
# o si ya existe instalación gestionada:
node scripts/install.mjs update --client <cliente>

# 4. Verificar SHA-256, config MCP y compatibilidad remota
node scripts/install.mjs verify --client <cliente> --check-remote --json
```

> **Regla crítica:** Instalar, actualizar o reparar AutoEDA **no** autoriza modificar proyectos de ingeniería. No modifiques entidades, requisitos, relaciones ni tareas durante este flujo.

---

## Descarga manual en formato ZIP (alternativa sin instalador)

Cuando un cliente no permita ejecutar `scripts/install.mjs` ni `npx skills` (o para importación manual directa), cada release oficial en [GitHub Releases](https://github.com/bach-e3va/autoeda-agent-kit/releases/latest) publica assets con nombres estables:

- **Skill individual (`<skill-id>.zip`):** `https://github.com/bach-e3va/autoeda-agent-kit/releases/latest/download/<skill-id>.zip` (contiene `<skill-id>/SKILL.md`, `AGENTS.md`, `manifest.json` y `references/`).
- **Paquete completo (`autoeda-skills-all.zip`):** `https://github.com/bach-e3va/autoeda-agent-kit/releases/latest/download/autoeda-skills-all.zip` (los 10 skills organizados en sus carpetas; no confundir con el ZIP del repositorio completo).
- **Verificación de integridad (`SHA256SUMS.txt`):** `https://github.com/bach-e3va/autoeda-agent-kit/releases/latest/download/SHA256SUMS.txt` (`sha256sum -c SHA256SUMS.txt` en Linux/macOS o `Get-FileHash` en PowerShell).

### Importación manual según cliente

- **Claude (web / Desktop):** para subir skills mediante ZIP usa los paquetes individuales `<skill-id>.zip` (cada ZIP ya expone la carpeta `<skill-id>/` en la raíz, sin carpeta padre extra).
- **Google Gemini (web / móvil):** en `gemini.google.com`, abre **More > Customize > Skills > Create** (*Upload* o *Create Manually*) y sube `SKILL.md` + `references/` desde el ZIP; luego invócalos con `/` o `@` tanto en web como en la app móvil.
- **ChatGPT (web / móvil):** extrae `<skill-id>.zip` o `autoeda-skills-all.zip` y adjunta `SKILL.md` y `references/` en tu Project o Custom GPT para reutilizarlos en web y móvil.
- **Clientes locales (Antigravity, Codex, Claude Code, Cursor, VS Code, OpenCode):** si no usas el instalador autónomo, extrae `<skill-id>.zip` o `autoeda-skills-all.zip` directamente dentro del directorio de skills del cliente evitando duplicados activos.

---

## Guías específicas por cliente

- [Google Antigravity](./installers/antigravity/README.md)
- [OpenAI Codex](./installers/codex/README.md)
- [Claude Code](./installers/claude-code/README.md)
- [Cursor](./installers/cursor/README.md)
- [Visual Studio Code](./installers/vscode/README.md)
- [OpenCode](./installers/opencode/README.md)
- [Clientes Web y Móvil (Claude, Google Gemini, ChatGPT) y MCP Genéricos](./installers/web-and-generic/README.md)

---

## Diagnóstico rápido

| Síntoma / Error | Causa probable | Solución |
|---|---|---|
| La sesión muestra herramientas retiradas o un número distinto de 51 | Caché MCP de una sesión o versión anterior del cliente | No reinstales repetidamente ni toques el servidor; reinicia completamente el cliente, abre una sesión nueva y verifica con `get_workspace_info`. |
| OAuth cancelado (`access_denied`) o `401` en sesión | Consentimiento cancelado o token vencido | Reintenta el flujo OAuth del cliente (`Authenticate`, `/mcp`, `codex mcp login autoeda`, `opencode mcp auth autoeda`). |
| `401 Unauthorized` con `WWW-Authenticate` al hacer `GET /mcp` sin cliente | Comportamiento normal del endpoint protegido | El servidor remoto está operativo; autentica desde tu cliente MCP. |
| `HASH_MISMATCH` en `validate` o `install` | Archivo alterado o descarga incompleta | Vuelve a obtener el kit desde el tag/rama oficial y ejecuta `node scripts/validate.mjs`. |
| `INCOMPATIBLE_MCP_VERSION` | El servidor es anterior a `mcpMinVersion` en `catalog.json` | Verifica el despliegue del servidor AutoEDA o usa la versión de kit compatible. |
| `INVALID_MCP_CONFIG` | Sintaxis inválida en JSON/JSONC/TOML previo | El instalador se detiene sin sobrescribir; corrige la sintaxis manualmente y reintenta. |
| `LOCAL_MODIFICATIONS_DETECTED` | Modificaste localmente un skill gestionado | Revisa tus cambios; usa `--force` solo si deseas sobrescribir (con respaldo automático) o `rollback`. |

---

## Documentación para desarrolladores

- [Cómo desarrollar, validar y publicar nuevos Skills](./docs/DEVELOPING_SKILLS.md)
- [Catálogo versionado (`catalog.json`)](./catalog.json)
- [Historial de cambios (`CHANGELOG.md`)](./CHANGELOG.md)
