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
   └──────────────┴───────────────────┴──► BOM / Pinout / Render FSD (`render_document`)
```

## 2. Reglas de enlaces tipados y cobertura real (`get_requirements_context` `traceability`)

1. **Descomposición jerárquica:** usar `data.parentId` para jerarquía (`stakeholder_need -> stakeholder_requirement -> system -> subsystem`) y `mutate_project` (`"create_relation"`) o `create_proposal` con `derived_from` (origen derivado -> destino padre) o `supersedes` (sin ciclos).
2. **Asignación e implementación:**
   - `allocates`: requisito origen -> bloque/componente/alimentación/pinout destino (cuenta para etapa `allocated`).
   - `implements`: elemento de diseño origen -> requisito destino (cuenta para etapa `implemented`).
3. **Verificación y validación:**
   - `verifies`: análisis/power/pinout/componente -> requisito destino.
   - `validates`: elemento o validación -> requisito/`system_definition` destino.
   - `related_to`: referencia informativa **excluida** de la cobertura real.
4. **Enlaces sospechosos y revisión:** si cambia materialmente cualquiera de los dos extremos tras `createdAt`/`reviewedAt` (o si falta historial verificable para demostrar equivalencia, o cambia la aplicabilidad `Obsoleto`/`Rechazado`), la relación de trazabilidad se marca `suspect: true`. Un cambio puramente administrativo de estado con historial completo equivalente no invalida enlaces activos, y `related_to` (referencia informativa) no genera sospecha de cobertura. Un enlace sospechoso puede cerrarse mediante revisión humana en la interfaz o revalidarse técnicamente con evidencia y versiones esperadas vía `resolve_requirement_issue` (`edit`, autoría de agente diferenciada que nunca equivale a aprobación humana).
5. **Contratos CAD y Firmware externos:** usar `get_requirements_context` (`sections: ["domain_requirements"]`, `domain: "cad" | "firmware"`), `manage_external_requirement_links` (`kicad`, `easyeda`, `esp_idf`, `generic`) y `notify_revalidation` (`target: "requirement_artifact"`, marca vínculos externos como `needs_revalidation` sin sobrescribir requisitos).

## 3. Qué evitar

- No crear relaciones circulares en `derived_from` o `supersedes` ni autorreferencias.
- No usar `related_to` para simular cobertura real de diseño o verificación.
- No duplicar requisitos dentro de módulos CAD o Firmware: enlazar mediante `requirementId` y contratos externos.
