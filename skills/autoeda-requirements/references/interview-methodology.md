# Interview Methodology — Continuous Product Definition

Conduct the interview in focused rounds (3–5 questions per turn) and persist confirmed or provisional facts to AutoEDA after **each** user response.

## Recommended Interview Phases

1. **Product Identity & Purpose (`system_definition`)**
   - Product name, code, core purpose, problem solved.
   - Explicit scope: what is inside the hardware/firmware boundary vs outside (`scope.included` / `scope.excluded`).
2. **Actors, Operating Environment & Modes (`system_definition`)**
   - Users, external systems, regulatory entities.
   - Operating/storage temperature, IP protection, shock/vibration, EMC/safety frameworks.
   - Key operating scenarios and power/functional modes (e.g., Active, Sleep, Fault, Bootloader).
3. **External Interfaces & Hard Constraints (`system_definition`)**
   - Power input, wired buses, wireless links, mechanical envelope, cost ceiling.
   - Mark unconfirmed estimates as `status: "provisional"` and log unknowns in `openQuestions`.
4. **Stakeholder Needs -> Requirements (`requirement`)**
   - Capture high-level `stakeholder_need` and `stakeholder_requirement` items first.
   - Derive concrete `system` and `subsystem` requirements linked via `parentId` or typed `derived_from` relations.
5. **Acceptance Criteria, Specs, Verification & Readiness**
   - Ensure every requirement has measurable `acceptance`, `verificationMethod` (`analysis | test | inspection | demonstration`), and `specs[]` for multiple quantitative bounds.
   - Run `check_fsd_readiness`, fix blockers, persist semantic observations via `record_semantic_review`, and render `render_document` (`kind: "fsd"`) draft (`profile: syrs | strs | subsystem | hardware | firmware`).

## Handling Corrections & Revisions

- When the user changes a prior answer, **locate and update** the existing `system_definition` or `requirement` entity (using its current `version` / `baseVersion`).
- Never create duplicate `REQ-NNN` entries for the same requirement when revising wording or limits.
- If a change affects child or linked requirements, check `list_relations` and update or flag impacted requirements.
