# Desarrollo y publicación de nuevos Skills de AutoEDA

Este documento describe el flujo oficial para añadir o actualizar Skills (por ejemplo, requisitos, arquitectura, alimentación, componentes, asignación de pines o revisión de compuerta) sin modificar el instalador ni rediseñar la distribución.

## Regla de oro

> **Un Skill nunca debe anunciar herramientas MCP, campos de esquema ni flujos que no existan en producción en `bach-e3va/autoeda`.**

La fuente de verdad editable de los Skills vive en `bach-e3va/autoeda` (`apps/web/public/skills/`), junto al servidor MCP y los contratos Zod (`packages/schemas`). `bach-e3va/autoeda-agent-kit` recibe la distribución curada y validada.

## Pasos para incorporar un nuevo Skill

1. **Verificar soporte real en el backend MCP (`bach-e3va/autoeda`):**
   - Comprobar en `packages/shared/src/mcp.ts` (`MCP_TOOL_CATALOG` / `MCP_TOOL_NAMES`) y `apps/api/src/mcp/tools/` que todas las herramientas necesarias están registradas, documentadas con su `outputSchema` y probadas.
   - Comprobar los contratos en `docs/agents/contracts.md` y `packages/schemas/`.
2. **Crear el directorio del Skill en `apps/web/public/skills/<skill-id>/`:**
   - `SKILL.md` con frontmatter conforme a [agentskills.io](https://agentskills.io/specification) (`name` igual al directorio, `description` <= 1024 chars, `license: MIT`, `compatibility`, `metadata.version`).
   - `AGENTS.md` con reglas operativas concisas.
   - `manifest.json` con `id`, `name`, `version`, `mcpMinVersion`, `publishedAt`, `changelog`, `files` y `references`.
   - `references/*.md` con guías detalladas cuando aplique.
3. **Regenerar catálogo y validar en `autoeda`:**
   ```bash
   pnpm skills:sync
   pnpm skills:check
   pnpm --filter @autoeda/web test
   pnpm --filter @autoeda/api test
   ```
   `skills:sync` verifica que no existan secretos, que el frontmatter es válido, que las herramientas MCP citadas existen en `MCP_TOOL_NAMES` y actualiza `catalog.json` + `packages/shared/src/skills-catalog.generated.ts`.
4. **Sincronizar hacia `bach-e3va/autoeda-agent-kit`:**
   - Automáticamente mediante `.github/workflows/publish-agent-kit.yml` (o manualmente con `node scripts/publish-agent-kit.mjs`).
5. **Validar y liberar en `autoeda-agent-kit`:**
   ```bash
   node scripts/build-catalog.mjs
   node scripts/validate.mjs
   node --test scripts/install.test.mjs
   ```
   Publicar tag SemVer (`vX.Y.Z`) para generar el GitHub Release con paquetes y `checksums.txt`.
   El instalador `scripts/install.mjs` y `npx skills add` descubren automáticamente cualquier nuevo Skill listado en `catalog.json` sin cambios de código.
