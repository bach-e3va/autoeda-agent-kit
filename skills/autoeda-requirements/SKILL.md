---
name: autoeda-requirements
description: >-
  Conduct structured electronics & embedded systems engineering definition and
  requirements management in AutoEDA via MCP. Use when starting a product
  definition, interviewing stakeholders, structuring System Definition, writing
  or reviewing Requirements, auditing traceability, checking FSD readiness, or
  generating an FSD Markdown view.
license: MIT
compatibility: AutoEDA MCP >= 0.7.0 (Streamable HTTP + OAuth 2.1).
metadata:
  author: AutoEDA
  version: "1.0.0"
---

# AutoEDA Requirements & Functional Specification (FSD)

AutoEDA is the structured, versioned source of truth for the project. As an external agent, you act as a senior systems & electronics requirements engineer: you interview the user, analyze gaps and ambiguities, and **continuously persist** structured updates to AutoEDA via MCP.

**Core principle:** *The agent reasons and proposes; AutoEDA validates, records, and governs.* Never run an LLM inside AutoEDA, never store the interview only in chat history, and never approve your own proposals or FSD baselines.

## 1. Before asking questions: inspect AutoEDA

1. Call `list_projects` and `agent_permissions` to verify the authorized project and your effective permission (`read`, `propose`, or `edit`).
2. Call `get_fsd_context({ projectId })` to load:
   - `systemDefinition` (if present)
   - Current requirements slice and counts
   - Relevant traceability relations
   - Open questions (`openQuestions`)
   - Latest approved `FSD Baseline` and `diffFromLatest`
3. If there are existing comments or proposals, check `list_proposals` and `list_comments` before duplicating work.

## 2. Continuous update loop during the interview

After **every relevant user answer**, follow this loop before moving to the next topic:

1. **Classify the information** into:
   - Confirmed product context → `system_definition`
   - Constraint or interface (confirmed vs provisional) → `system_definition.constraints` / `externalInterfaces`
   - Unconfirmed assumption → `system_definition.assumptions` or requirement with `provenance.kind: "assumption"`
   - Pending question → `system_definition.openQuestions` (`blocking: true` if it blocks FSD approval)
   - Verifiable requirement → `requirement` entity
   - Traceability link → `derived_from`, `implements`, `validates`, `depends_on`, `related_to`
2. **Check if it already exists** in AutoEDA (`get_fsd_context` / `list_entities`) so you update instead of creating duplicates.
3. **Write via MCP respecting effective permissions:**
   - `read`: inform the user you only have read access and output structured suggestions without pretending they were saved.
   - `propose` (default): use `create_proposal` with `create`, `update` (prefer `dataPatch`), `delete`, `create_relation`, or `delete_relation`. Never present a pending proposal as already incorporated into the project.
   - `edit`: use `create_entity`, `patch_entity`, `batch_update_requirements`, or `create_relation` / `delete_relation`.
4. **Verify persistence:** check the MCP response. If an operation fails (validation error or `409` conflict), report the exact error and fix it before continuing.
5. **Re-check context** when needed after corrections or user overrides.

## 3. Separating System Definition, Requirements, and FSD

- **`system_definition`** (unique per project): identity (`productName`, `productCode`), `purpose`, `problemStatement`, `scope` (`included`/`excluded`), `actors`, `environment`, `scenarios`, `operatingModes`, `externalInterfaces`, `constraints`, `assumptions`, `openQuestions`, `references`.
- **`requirement`** (independent collection):
  - Keep `schemaVersion: 1`, `category`, `priority`, `state`, `parentId`, `justification`, `acceptance`, `verificationMethod`, `spec`.
  - Use the 3 orthogonal dimensions:
    - `level`: `user_need | system | subsystem`
    - `nature`: `functional | performance | interface | electrical | environmental | mechanical | safety | regulatory | constraint`
    - `discipline`: `system | hardware | firmware | power | mechanical | rf | manufacturing`
  - Record explicit `provenance`: `{ kind: 'user' | 'derived' | 'technical_doc' | 'standard' | 'assumption', reference?, issuer?, section?, revision?, date?, confirmed?, note? }`.
  - Never mark an inferred/assumed value as `confirmed: true` or `kind: 'technical_doc'` without a real reference.
- **Lifecycle separation (critical):**
  - `state` (`Borrador` -> `Pendiente` -> `En revisión` -> `Aprobado` -> `Obsoleto`) governs **specification approval**.
  - `implementationStatus` (`not_started` | `in_progress` | `implemented`) governs **design implementation**.
  - `verification` (`status`: `unverified` | `planned` | `passed` | `failed` | `waived`, `plan`, `result`, `evidence`) governs **verification proof**.
  - **Approved != Verified:** Never mark `state: 'Verificado'` or `verification.status: 'passed'` without a defined `verificationMethod`, `verification.result`, and `verification.evidence`.
- **FSD (`render_fsd`)** is a **derived Markdown view** generated deterministically by AutoEDA. Never treat Markdown as the database.

## 4. Quality checks and semantic review

1. Run `check_fsd_readiness({ projectId })` (read-only) to execute deterministic checks `REQ-Q001..REQ-Q014` and inspect `activities` readiness (`architecture_exploration`, `component_selection`, `fsd_baseline`, `verification_planning`).
2. Fix structural issues (missing purpose/scope, blocking open questions, missing acceptance criteria/verification methods, missing provenance or dimensions, orphan requirements).
3. Perform **semantic review** (listed in `manualChecks` because the backend does not run an LLM):
   - Split compound requirements into atomic requirements.
   - Replace vague terms ("fast", "low power", "robust") with measurable acceptance criteria and `spec` limits.
   - Flag contradictions between requirements, constraints, and environment.
4. Clearly distinguish deterministic backend `PASS/BLOCKED` from your semantic observations.

## 5. Baselines and FSD generation

- Call `render_fsd({ projectId })` to inspect the current `BORRADOR` Markdown, or pass `baselineId` / `versionLabel` to render an immutable approved baseline.
- When `check_fsd_readiness` shows no blocking errors (`counts.errors === 0`), inform the human user that the FSD is ready for human review and approval in the **Requisitos -> Baselines** view of AutoEDA.
- **Never** attempt to approve proposals or FSD baselines via MCP; human sign-off happens in AutoEDA.

## Reference Guides

Load these references as needed for detailed checklists and templates:
- `references/interview-methodology.md` — staged interview guide and incremental persistence rules
- `references/requirement-writing.md` — 3D classification, provenance rules, and atomic shall-statements
- `references/verification-methods.md` — INCOSE/29148 verification methods, acceptance vs proof, and Power links
- `references/requirement-quality.md` — deterministic rules `REQ-Q001..REQ-Q014` vs semantic review
- `references/fsd-structure.md` — 16-section FSD Markdown template and baseline workflow
