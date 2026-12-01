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

## 2. Reglas por enlace MCP

1. **Descomposición de requisitos:** usar `data.parentId` para jerarquía (`user_need -> system -> subsystem`) y `create_relation` (`derived_from`, `depends_on`, `related_to`).
2. **Arquitectura que realiza requisitos:** vincular cada bloque (`block`), interfaz (`connection`) o bus clave con `create_relation({ fromEntityId: archEntityId, toEntityId: requirementId, relationType: 'implements' })`.
3. **Componentes en bloques:** asignar `data.blockId` en cada `component` / `group` (sin duplicar con relaciones artificiales) y usar `implements` hacia requisitos específicos de componente (p. ej. exactitud de referencia o aislamiento).
4. **Alimentación validada:** los elementos de `power` crean o mantienen relaciones `validates` contra requisitos eléctricos o de autonomía; consultar con `get_power_budget`.
5. **Documentación y verificación:** `render_fsd` consume el modelo canónico de D1. Un requisito pasa a `verification.status = 'passed'` únicamente cuando existe plan, resultado numérico/documental y referencia a la evidencia.

## 3. Qué evitar

- No crear relaciones circulares ni autorreferencias.
- No apuntar `implements` desde un elemento `Obsoleto`.
- No mantener tablas de cobertura "a mano" dentro de descripciones: consultar `list_relations`, `check_fsd_readiness`, `get_architecture_overview` y `get_power_budget`.
