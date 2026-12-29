# Interview Methodology — Continuous Product Definition

## Decide whether to ask

1. Check the current scope, decisions and relevant open questions against the engineer's latest instructions. Use only sources within the authorized scope (`autoeda-workflow`). Cite the origin and revision of historical evidence when used. A predecessor's design is context, never a default for the new project.
2. Scan coverage across seven engineering axes before asking: **(a) product scope & exclusions**, **(b) operating modes & duty cycles**, **(c) electrical/thermal envelope & autonomy**, **(d) external interfaces & protocols**, **(e) cost ceiling & batch size**, **(f) safety/regulatory constraints**, and **(g) edge cases & failure modes**. Mark each axis Clear, Partial, or Missing internally; skip axes that do not change a current decision.
3. For each remaining gap, identify a decision that must be made now. If two plausible answers would lead to the same action in this phase, defer the question. Use available evidence for derivable facts. Ask the engineer about unresolved intent, constraints or trade-offs.
4. Ask the smallest useful set of questions, **at most five per round** (and **one question at a time** when interactive clarification is preferable). Write each question as a complete, self-contained interrogative ending with `?` (never a cryptic topic label or bare requirement ID), followed by one plain-language **Why it matters** sentence and a **Recommended** option (with compact choices when discrete options exist). If none are needed, proceed without asking. Avoid reconfirming settled facts unless new evidence creates a material conflict.
5. **Incremental persistence:** after each accepted reply, prepare or persist only the changes it supports in AutoEDA before moving to the next major topic. Distinguish reported facts, proposals, open issues and explicit decisions. Follow the active mode for authorization and persistence. In Guided Mode, wait for consent to the proposed changes before writing. Never infer human approval from an interview answer.

## Choose the right level

| Phase | Example decision for a device with user profiles |
| --- | --- |
| Product definition | Should the device recognize returning users? |
| Requirements | Which settings must survive complete power loss, and what loss of recent changes is acceptable? |
| Architecture | Derive retention, capacity and write endurance from the data volume, update rate and service life. |
| Component selection | Compare storage options against those limits and documented compatibility constraints. |
| Firmware design | Specify the record format and recovery algorithm. |

Ask for an implementation detail early only when it changes a current decision. For example, a mandated memory interface constrains the hardware now. If the previous model used flash and the current scope already specifies retention, skip the storage question. Investigate only unresolved limits that matter now. A list of application states is useful at this stage only if it changes observable behavior, safety, resource limits or verification.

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
