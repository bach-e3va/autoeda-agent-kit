# Changelog

Todos los cambios notables de **AutoEDA Agent Kit** se documentan en este archivo.
Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y [Semantic Versioning](https://semver.org/lang/es/).

## [Unreleased]

### Added
- Incorporación del ejecutable autocontenido **AutoEDA Integration Bridge** (`bridge/autoeda-bridge.mjs` y `bridge/README.md`) sincronizado desde AutoEDA `v1.5.0` para conectar KiCad, EasyEDA Pro y ESP-IDF locales sin dependencias externas.
- Catálogo sincronizado a **9 Skills oficiales** (sumando `autoeda-cad` `1.1.0` y `autoeda-firmware` `1.1.0`) y **66 herramientas MCP** en `README.md`.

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

### Fixed
- Soporte JSONC completo (comentarios `//`, `/* */` y comas finales) en `scripts/install.mjs` al leer, verificar o desinstalar configuraciones como `opencode.jsonc`.
- Detección automática de `opencode.json` si no existe `opencode.jsonc`, y compatibilidad de `verify`, `install`, `--migrate` y `uninstall` tanto con `mcp.servers.autoeda` como con el formato legacy `mcp.autoeda` escrito por `opencode mcp add`.

### Added
- `verify --check-remote` consulta también `/api/v1/mcp/setup` y valida `mcpVersion >= mcpMinVersion` de cada Skill.
- `status` advierte copias duplicadas de Skills entre rutas globales y de workspace (por ejemplo `~/.agents/skills/` y `~/.config/opencode/skills/`).
- Documentación de diagnóstico en `README.md` e `installers/opencode/README.md` sobre `expires_in` vs `1970-01-21` en OpenCode.

## [1.0.1] - 2026-11-27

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
