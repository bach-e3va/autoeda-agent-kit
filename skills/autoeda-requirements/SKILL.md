---
name: autoeda-requirements
description: >-
  Conduct structured electronics engineering product definition, stakeholder
  interviews, system modeling, requirements management, traceability, quality checks,
  and FSD generation in AutoEDA via MCP.
license: MIT
compatibility: AutoEDA MCP >= 0.7.0 (Streamable HTTP + OAuth 2.1).
metadata:
  author: AutoEDA
  version: "1.2.0"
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
  - `level`: `user_need | system | subsystem`
  - `nature`: `functional | performance | interface | electrical | environmental | mechanical | safety | regulatory | constraint`
  - `discipline`: `system | hardware | firmware | power | mechanical | rf | manufacturing`
  - Always attach explicit `provenance` (`user`, `derived`, `technical_doc`, `standard`, `assumption`) and choose an exact `verificationMethod` (`analysis`, `test`, `inspection`, or `demonstration` — never use unsupported values such as `simulation` or `review`; do not force physical lab tests when an `analysis` or `inspection` suffices).
- **Lifecycle separation:** `state` (specification approval) != `implementationStatus` (design progress) != `verification.status` (evidence proof).
- **Traceability graph:** follow [references/traceability-model.md](references/traceability-model.md) using AutoEDA relations rather than manual spreadsheet flags.
- **Domain Packs (optional, on-demand):** load only matching packs under `references/domains/` to surface domain edge cases, safety margins, and verification checklists during the interview. **Never inject requirements or architecture decisions from a domain pack without explicit user confirmation.**

## 4. Deterministic Quality Gate & Semantic Review

1. Run `check_fsd_readiness({ projectId })` to inspect backend deterministic checks `REQ-Q001..REQ-Q014` and activity readiness.
2. Remediate structural errors (missing purpose/scope, blocking questions, missing acceptance criteria/verification methods, vague units, orphans).
3. Perform **semantic review** (`manualChecks`): split compound "shall" statements, challenge ambiguous adjectives ("low power", "fast", "robust"), and flag physical contradictions across requirements, environment, and constraints.
4. Distinguish clearly between deterministic backend `PASS/BLOCKED` findings and your semantic observations.

## 5. FSD Rendering & Baseline Hand-off

- Use `render_fsd({ projectId })` to preview the deterministic 16-section FSD Markdown (`BORRADOR` or frozen `baselineId`/`versionLabel`). Never treat Markdown as primary storage.
- When `check_fsd_readiness` reports zero blocking errors, hand off to the user for human approval in AutoEDA (`Requisitos -> Baselines`).

## Reference Library

- [references/interview-methodology.md](references/interview-methodology.md) — staged interview protocol and persistence rules
- [references/requirement-writing.md](references/requirement-writing.md) — atomic requirements, 3D taxonomy, and provenance rules
- [references/verification-methods.md](references/verification-methods.md) — selecting `analysis`, `test`, `inspection`, `demonstration`
- [references/requirement-quality.md](references/requirement-quality.md) — `REQ-Q001..REQ-Q014` backend checks vs semantic review
- [references/fsd-structure.md](references/fsd-structure.md) — 16-section FSD output & baseline lifecycle
- [references/system-models.md](references/system-models.md) — electronics & hardware system modeling
- [references/traceability-model.md](references/traceability-model.md) — end-to-end cross-module traceability graph
- Domain Packs (on-demand): [battery-portable](references/domains/battery-portable.md), [iot-rf-low-power](references/domains/iot-rf-low-power.md), [motor-drive-robotics](references/domains/motor-drive-robotics.md), [industrial-24v-plc](references/domains/industrial-24v-plc.md), [audio-precision-analog](references/domains/audio-precision-analog.md), [usb-pd-power-delivery](references/domains/usb-pd-power-delivery.md), [medical-safety-isolated](references/domains/medical-safety-isolated.md), [automotive-12v-24v](references/domains/automotive-12v-24v.md)
