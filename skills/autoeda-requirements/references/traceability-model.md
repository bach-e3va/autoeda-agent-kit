# Modelo de Trazabilidad Completa entre Módulos

AutoEDA calcula y preserva la trazabilidad a partir de **relaciones y referencias estructuradas en D1**, nunca duplicando estados manualmente en documentos Markdown.

## 1. Grafo canónico de ingeniería

```text
system_definition (alcance, restricciones, interfaces externas, supuestos)
   │
   ▼ parentId / derived_from
requirement (requisitos atómicos 3D + acceptance + verification)
   │ ◄──── implements ─────┐
   ├──────────────┬────────┴──────────┬──────────────────────┐
   ▼              ▼                   ▼                      ▼
architecture    component          power_source/rail/load   verification / power_verification
(BLK/IF/BUS)    (blockId + AML)    (validates relación)     (resultado y evidencia)
   │              │                   │
   └──────────────┴───────────────────┴──► BOM / Pinout / Render FSD (`render_fsd`)
```

## 2. Reglas de enlaces tipados y cobertura real (`get_requirements_traceability`)

1. **Descomposición jerárquica:** usar `data.parentId` para jerarquía (`stakeholder_need -> stakeholder_requirement -> system -> subsystem`) y `create_relation` con `derived_from` (origen derivado -> destino padre) o `supersedes` (sin ciclos).
2. **Asignación e implementación:**
   - `allocates`: requisito origen -> bloque/componente/alimentación/pinout destino (cuenta para etapa `allocated`).
   - `implements`: elemento de diseño origen -> requisito destino (cuenta para etapa `implemented`).
3. **Verificación y validación:**
   - `verifies`: análisis/power/pinout/componente -> requisito destino.
   - `validates`: elemento o validación -> requisito/`system_definition` destino.
   - `related_to`: referencia informativa **excluida** de la cobertura real.
4. **Enlaces sospechosos y revisión:** si cambia cualquiera de los dos extremos tras `createdAt`/`reviewedAt`, la relación se marca `suspect: true` hasta que un humano la revise.
5. **Contratos CAD y Firmware externos:** usar `get_cad_firmware_requirements_context`, `link_external_requirement_artifact` (`kicad`, `easyeda`, `esp_idf`, `generic`) y `notify_external_artifact_change` (marca vínculos externos como `needs_revalidation` sin sobrescribir requisitos).

## 3. Qué evitar

- No crear relaciones circulares en `derived_from` o `supersedes` ni autorreferencias.
- No usar `related_to` para simular cobertura real de diseño o verificación.
- No duplicar requisitos dentro de módulos CAD o Firmware: enlazar mediante `requirementId` y contratos externos.
