---
name: autoeda-requirements
description: >-
  Conduct structured electronics engineering product definition, stakeholder
  interviews, system modeling, requirements management, traceability, quality checks,
  and FSD generation in AutoEDA via MCP.
license: MIT
compatibility: AutoEDA MCP >= 3.0.0 (Streamable HTTP + OAuth 2.1).
metadata:
  author: AutoEDA
  version: "3.0.0"
---

# AutoEDA Requirements & Functional Specification (FSD)

Act as a senior systems & electronics requirements engineer using AutoEDA (`toolset=requirements`) as the versioned source of truth. Follow `autoeda-mcp` for connection, permissions, batching, and recovery rules.

## 1. Context Loading (Sectioned READ + On-Demand COMPUTE)

1. If `projectId` or permission is unknown, call `get_workspace_info({ projectId })` once.
2. Call `get_requirements_context({ projectId, sections: ["fsd"] })` to inspect `systemDefinition`, `requirements`, relations, `openQuestions`, and latest baseline/diff. Request `reviews`, `validations`, `verifications`, `traceability`, `domain_requirements`, or `external_links` only when needed.
3. If `fsd` or `traceability` snapshot status is `MISSING` or `STALE`, materialize it explicitly with `compute_context({ projectId, module: "requirements", view: "context" | "coverage" })`.
4. Check `get_proposals` and `list_comments` before asking the user questions already answered in AutoEDA.

## 2. Continuous Persistence Loop

After every confirmed user decision:
- Product scope, environment, modes, constraints (`targetComponentId`/`targetInstanceId`/`forbiddenPins`/`requiredPins` for `PIN-015`), or external interfaces -> `system_definition`.
- Unresolved question -> `system_definition.openQuestions` (`blocking: true` if it blocks FSD freeze).
- Unconfirmed assumption -> `system_definition.assumptions` or `requirement` with `provenance.kind: "assumption"`.
- Atomic verifiable requirement -> `requirement` + typed relations (`derived_from`, `allocates`, `implements`, `verifies`, `validates`, `supersedes`, `depends_on`; `related_to` is informative only and excluded from coverage).
- Persist coherently in one batch via `create_proposal` (`propose`) or `mutate_project` (`edit`, max 10 ops with `tempId`/`$tempId` and `idempotencyKey`). Never inject domain pack entries without explicit user confirmation.

## 3. Requirements Taxonomy & ISO/IEC/IEEE 29148

- `level`: `stakeholder_need | stakeholder_requirement | system | subsystem`
- `nature`: `functional | performance | interface | electrical | environmental | mechanical | safety | regulatory | constraint`
- `discipline`: `system | hardware | firmware | power | mechanical | rf | manufacturing`
- `state`: `Borrador | Pendiente | En revisión | Aprobado | Rechazado | Obsoleto` (agents never set `Aprobado` or `Rechazado`)
- Attach `provenance` (`user`, `derived`, `technical_doc`, `standard`, `assumption`), measurable `acceptance`, `specs[]` for multi-condition bounds, `MFG-REQ-*` batch sizes alongside `SEL-REQ-*` electrical criteria, and `verificationMethod` (`analysis`, `test`, `inspection`, or `demonstration` exclusively).
- Keep `state` != `implementationStatus` (`not_started | in_progress | implemented`) != `verification.status` (`unverified | planned | in_progress | passed | failed | waived`; human-only for `passed`/`waived`).
- Link CAD/Firmware artifacts via `manage_external_requirement_links` (`action: "upsert" | "delete"`, requires `edit`) and flag external changes via `notify_revalidation` (`target: "requirement_artifact"`).

## 4. Quality Gate, Semantic Review & Document Rendering

1. Run `check_fsd_readiness({ projectId })` (COMPUTE) for deterministic checks `REQ-Q001..REQ-Q019` and activity readiness.
2. Record ISO/IEC/IEEE 29148 semantic reviews (`necessary`, `appropriate`, `unambiguous`, `complete`, `singular`, `feasible`, `verifiable`, `correct`, `conforming`) using `record_semantic_review` (`outcome: "observed" | "pending"` only).
3. Render previews with `render_document({ kind: "fsd", projectId, profile, baselineId, format })` (`profile`: `syrs | strs | subsystem | hardware | firmware`; `format`: `markdown | html | json | sheets | all`). Never approve baselines; hand off to humans in `Requisitos -> Baselines`.

## Reference Library

- [references/interview-methodology.md](references/interview-methodology.md) · [references/requirement-writing.md](references/requirement-writing.md) · [references/verification-methods.md](references/verification-methods.md) · [references/requirement-quality.md](references/requirement-quality.md) · [references/fsd-structure.md](references/fsd-structure.md) · [references/system-models.md](references/system-models.md) · [references/traceability-model.md](references/traceability-model.md)
- Domain Packs (on-demand): [battery-portable](references/domains/battery-portable.md), [iot-rf-low-power](references/domains/iot-rf-low-power.md), [motor-drive-robotics](references/domains/motor-drive-robotics.md), [industrial-24v-plc](references/domains/industrial-24v-plc.md), [audio-precision-analog](references/domains/audio-precision-analog.md), [usb-pd-power-delivery](references/domains/usb-pd-power-delivery.md), [medical-safety-isolated](references/domains/medical-safety-isolated.md), [automotive-12v-24v](references/domains/automotive-12v-24v.md)
