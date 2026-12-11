---
name: autoeda-requirements
description: >-
  Conduct structured electronics engineering product definition, stakeholder
  interviews, system modeling, requirements management, traceability, quality checks,
  and FSD generation in AutoEDA via MCP.
license: MIT
compatibility: AutoEDA MCP >= 2.0.0 (Streamable HTTP + OAuth 2.1).
metadata:
  author: AutoEDA
  version: "1.4.0"
---

# AutoEDA Requirements & Functional Specification (FSD)

AutoEDA is the structured, versioned source of truth for the project. As an external agent, act as a senior systems & electronics requirements engineer: gather existing project state first, resolve key engineering decisions with the user, model the hardware system boundaries, and **continuously persist** verified updates via MCP.

**Core principle:** *The agent interviews, models, and proposes; AutoEDA validates, stores, and governs.* Never store decisions only in chat history, never turn unconfirmed assumptions into approved requirements, and never approve your own proposals or FSD baselines.

## 1. Before asking questions: gather existing context

1. Call `list_projects` and `agent_permissions` to confirm the target project and your effective permission (`read`, `propose`, or `edit`).
2. Call `get_fsd_context({ projectId })` to load existing `systemDefinition`, `requirements`, traceability relations, `openQuestions`, and latest approved `FSD Baseline` + diff.
3. Inspect `get_architecture_overview`, `get_power_budget`, `list_proposals`, and `list_comments` so you never repeat questions already answered in AutoEDA.

## 2. Incremental interview & continuous persistence loop

After **every relevant user answer**, run this loop before moving on:

1. **Classify the finding:**
   - Confirmed product context, actors, environment, modes, constraints, or external interfaces -> `system_definition`
   - Open unresolved decision -> `system_definition.openQuestions` (`blocking: true` if it blocks FSD freeze)
   - Unconfirmed assumption -> `system_definition.assumptions` or requirement with `provenance.kind: "assumption"`
   - Atomic verifiable requirement -> `requirement` entity
   - Cross-module link -> `derived_from`, `implements`, `validates`, `depends_on`, `related_to`
2. **Avoid duplicates:** inspect existing records via `get_fsd_context` / `list_entities` before creating new ones.
3. **Persist according to permission:**
   - `read`: present structured recommendations only; never claim changes were saved.
   - `propose` (default): submit via `create_proposal` (`create`, `update` with `dataPatch`, `create_relation`, `delete_relation`). Clearly state proposals await human review.
   - `edit`: use `create_entity`, `patch_entity`, `batch_update_requirements`, or `create_relation` / `delete_relation`.
4. **Verify persistence & handle errors:** resolve validation errors or `409` version conflicts immediately before advancing.

## 3. System Models, Dimensions & Traceability

- **`system_definition`** (unique per project): define product scope, environment, operating modes, external electrical/mechanical/communications interfaces, constraints (`constraints[]` optionally supports `targetComponentId`, `targetInstanceId`, `forbiddenPins`, `requiredPins` for deterministic `PIN-015` validation), assumptions, and open questions. See [references/system-models.md](references/system-models.md) for electronics modeling patterns (never impose L0/L1/L2 firmware layers onto hardware blocks).
- **`requirement`** (3D taxonomy + lifecycle):
  - `level`: `stakeholder_need | stakeholder_requirement | system | subsystem`
  - `nature`: `functional | performance | interface | electrical | environmental | mechanical | safety | regulatory | constraint`
  - `discipline`: `system | hardware | firmware | power | mechanical | rf | manufacturing`
  - `state` (baseline lifecycle): `Borrador | Pendiente | En revisión | Aprobado | Rechazado | Obsoleto` (never set `Aprobado` as an agent)
  - Always attach explicit `provenance` (`user`, `derived`, `technical_doc`, `standard`, `assumption`), measurable `acceptance`, and exact `verificationMethod` (`analysis`, `test`, `inspection`, or `demonstration` — never use unsupported values such as `simulation` or `review`; do not force physical lab tests when an `analysis` or `inspection` suffices).
  - Use multi-condition `specs[]` (with `label`, `condition`, canonical unit) whenever a requirement defines several quantitative bounds (e.g., operating temp, storage temp, charging window) and capture target manufacturing lot/batch requirements (`MFG-REQ-*`) so `autoeda-components` and `get_bom` prioritize the real production volume alongside `SEL-REQ-*` electrical criteria.
- **Lifecycle separation:** `state` (specification approval) != `implementationStatus` (`not_started | in_progress | implemented`) != `verification.status` (`unverified | planned | in_progress | passed | failed | waived`; agents cannot set `passed` or `waived`) != **Stakeholder Validation** (`list_stakeholder_validations`).
- **Traceability graph:** follow [references/traceability-model.md](references/traceability-model.md) using typed directional relations (`derived_from`, `allocates`, `implements`, `verifies`, `validates`, `supersedes`, `depends_on`, `related_to`) and CAD/Firmware integration tools (`get_requirements_traceability`, `get_cad_firmware_requirements_context`, `link_external_requirement_artifact`, `notify_external_artifact_change`). `related_to` is purely informative and does NOT count toward coverage.
- **Domain Packs (optional, on-demand):** load only matching packs under `references/domains/` to surface domain edge cases, safety margins, and verification checklists during the interview. **Never inject requirements or architecture decisions from a domain pack without explicit user confirmation.**

## 4. Deterministic Quality Gate & Semantic Review

1. Run `check_fsd_readiness({ projectId })` to inspect backend deterministic checks `REQ-Q001..REQ-Q019`, semantic summary, validation/verification summary, and activity readiness.
2. Remediate structural errors (missing purpose/scope, blocking questions, missing acceptance criteria/verification methods, vague units, orphans, unconfirmed assumptions in approved requirements).
3. Perform **semantic review** (`manualChecks`) evaluating ISO/IEC/IEEE 29148 quality characteristics (`necessary`, `appropriate`, `unambiguous`, `complete`, `singular`, `feasible`, `verifiable`, `correct`, `conforming`) and persist observations with `record_semantic_review` (`outcome: "observed" | "pending"` only — human engineers decide `approved`/`rejected`).
4. Distinguish clearly between deterministic backend `PASS/BLOCKED` findings and your semantic observations.

## 5. Multi-Profile Rendering & Baseline Hand-off

- Use `render_fsd({ projectId, profile, baselineId, format })` (`profile`: `syrs | strs | subsystem | hardware | firmware`, `format`: `markdown | html | json | sheets | all`, defaulting to `markdown`, template `autoeda-syrs-1.0`) to preview structured documents (`BORRADOR` or frozen `baselineId`/`versionLabel`). Never treat Markdown/HTML as primary storage.
- Strict baseline policy blocks approval when active requirements are not `Aprobado` unless an explicit human exception reason is recorded. Hand off to the user for human approval in AutoEDA (`Requisitos -> Baselines`).

## Reference Library

- [references/interview-methodology.md](references/interview-methodology.md) — staged interview protocol and persistence rules
- [references/requirement-writing.md](references/requirement-writing.md) — atomic requirements, 3D taxonomy, and provenance rules
- [references/verification-methods.md](references/verification-methods.md) — selecting `analysis`, `test`, `inspection`, `demonstration`
- [references/requirement-quality.md](references/requirement-quality.md) — `REQ-Q001..REQ-Q019` backend checks vs semantic review
- [references/fsd-structure.md](references/fsd-structure.md) — 16-section FSD output & baseline lifecycle
- [references/system-models.md](references/system-models.md) — electronics & hardware system modeling
- [references/traceability-model.md](references/traceability-model.md) — end-to-end cross-module traceability graph
- Domain Packs (on-demand): [battery-portable](references/domains/battery-portable.md), [iot-rf-low-power](references/domains/iot-rf-low-power.md), [motor-drive-robotics](references/domains/motor-drive-robotics.md), [industrial-24v-plc](references/domains/industrial-24v-plc.md), [audio-precision-analog](references/domains/audio-precision-analog.md), [usb-pd-power-delivery](references/domains/usb-pd-power-delivery.md), [medical-safety-isolated](references/domains/medical-safety-isolated.md), [automotive-12v-24v](references/domains/automotive-12v-24v.md)


## MCP 1.8 contracts

Requirement batches are atomic: any invalid target, version, governance or projected graph aborts the entire batch. `specs[]` replaces the full list in partial updates; component `specs` remains an object merge. `delete_external_requirement_artifact({projectId, linkId})` requires `edit` and only removes that external link. `render_fsd(format: "sheets" | "all")` returns sheets as an array of `{name, rows}`. REQ-Q014 reports power verification failures; REQ-Q019 reports coverage. Agents cannot reject requirements, record final verification outcomes or alter human confirmations; preserve approved content unchanged and request human decisions.

## MCP 2 response and engineering contract

MCP 2 returns native entity/metadata objects. `get_requirements_traceability(limit,offset)` pages coverage items and external links independently while keeping global coverage counters. `get_cad_firmware_requirements_context` pages requirements and normalizes nested links; metadata remains opaque user data. `render_design_package(sections)` evaluates only the requested section dependencies. A metadata-only overview reports global validation as not_evaluated with unknown counts, not as a successful gate. The validation section includes grouped XMOD counts and maxXmodFindings-limited evidence; snapshots are never rewritten by a projection. `render_fsd` sheets/all use their MCP schemas and formula-safe cells. Do not approve baselines, waivers or human confirmations.
