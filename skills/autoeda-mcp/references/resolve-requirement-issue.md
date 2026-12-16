# `resolve_requirement_issue` — referencia compacta de argumentos (9 variantes)

Cambiar a esta referencia únicamente al construir llamadas a
`resolve_requirement_issue`. El servidor publica el esquema discriminado
completo en `tools/list`; algunos clientes lo presentan de forma genérica, así
que esta tabla es la referencia operativa mínima. Todas las variantes exigen
`projectId`, `idempotencyKey` (`ts:<unix_ms>:<id>` o UUIDv7), `kind`, `basis`
(`documented|derived|calculated|communicated_decision`) y evidencia (≥3
caracteres; ≥10 en `semantic_review`/`relation`), salvo que la fila indique
otra cosa. Vínculo tipado obligatorio según la base: `documented`→`reference`,
`derived`→`sourceRefs`, `calculated`/`communicated_decision`→`extractedValue`.

| `kind` | Campos obligatorios además de los comunes | Precondiciones / notas |
|---|---|---|
| `assumption` | `requirementId`, `itemId`, `expectedVersion` | Opcional: `correctedStatement`, `targetField`, `sourceRefs[]`, `reference`, `extractedValue`, `unit`, `resolutionNote`. El supuesto debe estar en `TBR`; una resolución vigente sobre el mismo enunciado conflicta (re-resolver solo si está obsoleta). |
| `open_item` | `requirementId`, `itemId`, `expectedVersion` | Opcional: `correctedNote`, `specToAdd`, `specToReplaceId`, `correctedAcceptance`, `targetField`, `sourceRefs[]`, `reference`, `extractedValue`, `unit`. Si el campo estructurado declarado no se satisface en la misma operación, no cierra. |
| `semantic_review` | `requirementId`, `reviewId`, `observation`, `expectedVersion` | Cierra solo observaciones de **otro** agente (nunca la propia ni dictámenes humanos), sobre la huella vigente; la misma característica la fija el servidor desde la observación objetivo. |
| `relation` | `relationId`, `expectedReviewedAt` (string o `null`), `expectedEndpointVersions` (exactamente los 2 extremos) | Opcional: `requirementId` (debe ser un extremo), `reference`. Revalida sin recrear la relación. |
| `system_question` | `itemId`, `expectedVersion`, `answer` | Opcional: `systemDefinitionId` (se resuelve la única si se omite), `sourceRefs[]`, `reference`, `extractedValue`. La respuesta queda registrada; `blocking` se conserva. |
| `system_condition` | `section` (`constraint`/`assumption`/`external_interface`), `itemId`, `expectedVersion` | Opcional: `systemDefinitionId`, `sourceRefs[]`, `reference`, `extractedValue`. El estado sigue `provisional`; nunca `confirmed` por agente. |
| `stakeholder_prepare` | `title`, `scope`, `stakeholders`, `criteria`, `requirementIds`, `expectedRequirementVersions` (exacto por requisito) | Prepara en `in_validation`; no decide. |
| `baseline_prepare` | `expectedCandidateHash`, `justification` | Exige snapshot `requirements/overview` FRESH (materializar antes con `compute_context`); no crea baseline. |
| `waiver_prepare` | `findingKey`, `gate` (`G3`/`G4`), `justification`, `riskAssessment`, `expiresAt` (futura) | Exige readiness FRESH y hallazgo elegible; no concede la exención. REQ-Q008/REQ-Q020 nunca son eximibles. |

Recuperación: ante pérdida de respuesta, reintentar con **exactamente la misma
`idempotencyKey` y el mismo payload** dentro de la ventana de 7 días (devuelve
el resultado original). Misma clave con payload distinto →
`IDEMPOTENCY_CONFLICT`; clave expirada → `IDEMPOTENCY_EXPIRED`; versión/revisión
obsoleta → `REVISION_CONFLICT`. No inventar una clave nueva a ciegas ni repetir
la escritura sin comprobar el estado.
