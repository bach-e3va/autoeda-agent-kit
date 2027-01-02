# Changelog

Todos los cambios notables de **AutoEDA Agent Kit** se documentan en este archivo.
Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y [Semantic Versioning](https://semver.org/lang/es/).

## [Unreleased]

## [4.2.0] - 2027-01-02

- El catálogo completo reúne 51 herramientas MCP. Incluye consultas PDR, CDR y de campañas, preparación de borradores y observaciones, y exportación de la VCRM con `render_document`.
- Se sincronizan las diez skills y el Integration Bridge de AutoEDA 4.2.0. Las guías distinguen la preparación de evidencias del cierre de fase y la liberación de lote, que requieren firma humana.

## [4.1.0] - 2026-12-29

- Sincronización de Skills y Bridge autocontenido desde AutoEDA `v4.1.0` (`d071845`): `autoeda-workflow` 1.7.3, `autoeda-requirements` 4.2.3, `autoeda-architecture` 3.1.0, `autoeda-power` 4.2.2, `autoeda-components` 3.1.0, `autoeda-pin-assignment` 3.1.2 y `autoeda-review` 3.7.2.
- Las guías delimitan las fuentes autorizadas, permiten omitir la entrevista cuando no quedan decisiones materiales pendientes, refuerzan la relectura tras cambios efectivos, las citas en texto plano y la cabecera ejecutiva de tres líneas en informes técnicos.

## [4.0.0] - 2026-12-21

### Added
- Sincronización completa de los 10 Skills oficiales desde AutoEDA 4.0.0 (`autoeda-mcp` 4.0.0, `autoeda-power` 4.2.0, `autoeda-requirements` 4.1.0, `autoeda-review` 3.6.0, `autoeda-architecture` 3.1.0, `autoeda-components` 3.1.0, `autoeda-pin-assignment` 3.1.0, `autoeda-cad` 3.0.0, `autoeda-firmware` 3.0.0, `autoeda-workflow` 1.6.0).
- Soporte y guías actualizadas para **Google Gemini (web y móvil)** (`Settings > Connected Apps` + `More > Customize > Skills`, con sincronización automática a la app móvil y nota para Gemini CLI) y **ChatGPT (web y móvil)** (`Developer Mode > Apps / Connectors` + Project / Custom GPT).
- Perfil ligero `?toolset=inspect` (7 herramientas READ) y documentación del modo opcional de cómputo local en escritorio `bridge/autoeda-bridge.mjs mcp-local` (`stdio`, `authoritative: false`, credenciales técnicas `abridge_*`).
- Inclusión explícita de `bridge/` en los paquetes de Release (`.tar.gz` / `.zip`) y verificación de integridad del bundle en `scripts/validate.mjs`.

### Fixed
- Rangos de reglas deterministas actualizados a v4.0.0 (`REQ-Q001..REQ-Q020`, `ARC-001..ARC-023`, `PWR-001..PWR-036`, `PIN-001..PIN-026`, `pin-rules-2.4.0`, `XMOD-001..XMOD-017 + XMOD-PIN-BOM`) y corrección del conteo `18 WRITE` en `AGENTS.md`.
- Resumen final de `AGENTS.md` (paso 15) simplificado para usuarios de ingeniería no técnicos, reservando hashes y rutas detalladas para diagnóstico de errores o solicitud explícita.

## [3.4.0] - 2026-12-16

### Added
- Sincronización oficial de Skills desde AutoEDA 3.4.0: `autoeda-mcp` 3.5.0 (con referencia compacta por variante de `resolve_requirement_issue` en `references/resolve-requirement-issue.md` para clientes que no despliegan el esquema discriminado completo) y `autoeda-power` 3.1.0 (dropout del LDO evaluado en peor caso). Los demás Skills no cambian.

### Fixed
- Correcciones de validación funcional MCP reflejadas en los procedimientos: independencia del cierre técnico semántico (un agente no cierra su propia observación), REQ-Q008/REQ-Q020 nunca eximibles, códigos de error MCP específicos conservados (`IDEMPOTENCY_CONFLICT`, `IDEMPOTENCY_EXPIRED`, `REVISION_CONFLICT`, `SNAPSHOT_REQUIRED`, `INCOMPLETE_COVERAGE`), snapshots recién calculados representativos aunque contengan entradas expiradas, y respuesta `overview` compacta por defecto.

## [3.3.0] - 2026-12-16

### Added
- Sincronización oficial de Skills desde AutoEDA 3.3.0: `autoeda-mcp`, `autoeda-requirements` y `autoeda-review` 3.4.0 y `autoeda-workflow` 1.4.0 (con `mcpMinVersion` 3.3.0), incluyendo la resolución técnica gobernada mediante `resolve_requirement_issue`, la recuperación idempotente corregida (misma clave y payload, ventana de 7 días) y procedimientos de llamada optimizados.

### Changed
- Documentación e instaladores alineados al catálogo vigente de **47 herramientas** (`18 READ / 18 WRITE / 11 COMPUTE`) y **10 Skills** oficiales.
- Bundle autocontenido del Integration Bridge actualizado desde la fuente de AutoEDA.

### Fixed
- Conteos documentales obsoletos (46 herramientas / 17 WRITE) en `README.md`, `AGENTS.md` e instaladores por cliente.

## [3.0.1] - 2026-12-13

### Added
- Empaquetado reproducible y determinista de Agent Skills en formato ZIP (`scripts/package-skills.mjs`, `scripts/package-skills.test.mjs`) y publicación automática en GitHub Releases (`.github/workflows/release.yml`) de `<skill-id>.zip` por cada skill del catálogo, `autoeda-skills-all.zip` y `SHA256SUMS.txt` con nombres estables.

### Fixed
- Alineación documental y de instaladores a **MCP v3.0.0** (**46 herramientas** en catálogo completo `18 READ / 17 WRITE / 11 COMPUTE`, **9 Skills oficiales** y `get_workspace_info`), eliminando referencias a versiones 1.x, conteos antiguos (`7 skills`, `42`/`66 herramientas`) y herramientas retiradas (`list_projects`, `agent_permissions`, `list_tasks`, `get_fsd_context`, `suggest_task`).
- Instrucción universal oficial unificada en `README.md`, `AGENTS.md` (procedimiento autónomo de 15 pasos e instrucción de continuación tras reinicio) y guías en `installers/*`.
- `scripts/build-catalog.mjs` ordena los 9 skills canónicos y deriva `mcp.minVersion` desde `skills[*].mcpMinVersion` (`3.0.0`, eliminando `0.7.0`).
- `scripts/install.mjs` detecta duplicados cruzados en Google Antigravity (`~/.gemini/config/plugins/autoeda/skills/`, `~/.gemini/config/skills/`, `~/.agents/skills/`, `.agents/skills/`) y OpenAI Codex (`~/.agents/skills/`, `.agents/skills/`, `~/.codex/skills/`, `.codex/skills/`).
- `scripts/validate.mjs` añade comprobaciones automatizadas de coherencia documental, herramientas retiradas, conteos/rangos obsoletos, completitud de skills, metadatos de compatibilidad e instrucción universal.

## [3.0.0] - 2026-12-13

### Changed
- Consolidación MCP v3 (`46` herramientas, `9` skills oficiales) e incorporación de AutoEDA Integration Bridge (`bridge/autoeda-bridge.mjs`).

## [1.2.0] - 2026-12-02

### Changed
- Alineación completa con **AutoEDA v1.2.0** y la modernización del servidor MCP remoto bajo especificación **MCP `2026-07-28`** (Streamable HTTP oficial, salidas estructuradas `outputSchema`/`structuredContent`, paginación y OAuth 2.1 con **CIMD** + **DCR** + PKCE `S256`).
- Catálogo actualizado a **7 Skills oficiales** y **42 herramientas MCP**:
  - `autoeda-mcp` `1.4.0`
  - `autoeda-requirements` `1.2.0`
  - `autoeda-architecture` `1.1.0`
  - `autoeda-power` `1.0.0`
  - `autoeda-components` `1.1.0`
  - `autoeda-pin-assignment` `1.1.0`
  - `autoeda-review` `1.1.0`
- Actualización de `plugins/antigravity/plugin.json`, `scripts/build-catalog.mjs`, `README.md`, `AGENTS.md`, `docs/DEVELOPING_SKILLS.md` e `installers/web-and-generic/README.md`.

## [1.1.0] - 2026-12-01

### Added
- Expansión inicial de Skills de dominio (`autoeda-architecture`, `autoeda-power`, `autoeda-components`, `autoeda-pin-assignment`, `autoeda-review`) sincronizada desde `bach-e3va/autoeda`.

## [1.0.2] - 2026-11-27

### Added
- Empaquetado reproducible y determinista de Agent Skills en formato ZIP (`scripts/package-skills.mjs`, `scripts/package-skills.test.mjs`) y publicación automática en GitHub Releases (`.github/workflows/release.yml`) de `<skill-id>.zip` por cada skill del catálogo, `autoeda-skills-all.zip` y `SHA256SUMS.txt` con nombres estables.

### Fixed
- Soporte JSONC completo (comentarios `//`, `/* */` y comas finales) en `scripts/install.mjs` al leer, verificar o desinstalar configuraciones como `opencode.jsonc`.
- Detección automática de `opencode.json` si no existe `opencode.jsonc`, y compatibilidad de `verify`, `install`, `--migrate` y `uninstall` tanto con `mcp.servers.autoeda` como con el formato legacy `mcp.autoeda` escrito por `opencode mcp add`.

### Added
- `verify --check-remote` consulta también `/api/v1/mcp/setup` y valida `mcpVersion >= mcpMinVersion` de cada Skill.
- `status` advierte copias duplicadas de Skills entre rutas globales y de workspace (por ejemplo `~/.agents/skills/` y `~/.config/opencode/skills/`).
- Documentación de diagnóstico en `README.md` e `installers/opencode/README.md` sobre `expires_in` vs `1970-01-21` en OpenCode.

## [1.0.1] - 2026-11-27

### Added
- Empaquetado reproducible y determinista de Agent Skills en formato ZIP (`scripts/package-skills.mjs`, `scripts/package-skills.test.mjs`) y publicación automática en GitHub Releases (`.github/workflows/release.yml`) de `<skill-id>.zip` por cada skill del catálogo, `autoeda-skills-all.zip` y `SHA256SUMS.txt` con nombres estables.

### Fixed
- Tolerancia a UTF-8 BOM (`\uFEFF`) en archivos JSON MCP existentes de Windows al ejecutar `scripts/install.mjs`.

## [1.0.0] - 2026-11-27

### Added
- Publicación inicial oficial de `bach-e3va/autoeda-agent-kit`.
- Skills completos conforme al estándar [Agent Skills](https://agentskills.io/):
  - `autoeda-mcp` `1.2.0` (conexión MCP remota por Streamable HTTP + OAuth 2.1 PKCE S256 + guías multi-cliente).
  - `autoeda-requirements` `1.0.0` (definición de producto, entrevista continua, requisitos 3D, trazabilidad, calidad `REQ-Q001..REQ-Q014` y FSD con 5 referencias).
- Catálogo versionado `catalog.json` (esquema v2) con inventario completo de archivos, bytes y hashes SHA-256.
- Instalador cross-platform idempotente `scripts/install.mjs` (Node.js ESM sin dependencias externas) con subcomandos `install`, `update`, `status`, `verify`, `rollback` y `uninstall`.
- Manifiesto y reglas de plugin para Google Antigravity (`plugins/antigravity/`) y guías por cliente en `installers/`.
- Validación automatizada (`scripts/validate.mjs`) y suite de pruebas (`scripts/install.test.mjs`) en GitHub Actions (Linux y Windows) + workflow de release.
