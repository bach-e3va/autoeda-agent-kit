---
name: autoeda-workflow
description: >-
  Coordinate end-to-end electronics engineering projects in AutoEDA across requirements,
  architecture, components, power, pinout, BOM, CAD, firmware, validation, and review.
  Use to plan next steps, resume existing projects across sessions or agents, route to
  specialized AutoEDA skills, manage cross-domain dependencies and iteration loops, and
  enforce governance and token/tool efficiency without duplicating AutoEDA's deterministic engine.
license: MIT
compatibility: AutoEDA MCP >= 4.0.0 (Streamable HTTP + OAuth 2.1). Requires a server
  exposing the Readiness section of `get_requirements_context`.
metadata:
  author: AutoEDA
  version: "1.8.0"
---

# AutoEDA Engineering Workflow Coordinator

Coordinate electronics engineering work above specialized AutoEDA skills and AutoEDA's deterministic MCP v4 engine (`@autoeda/engineering` + D1). Act as a pragmatic systems engineering coordinator: decide **what** engineering step is needed next, **which** specialized skill and context to load, **how** to apply changes safely under AutoEDA governance, and **when** to iterate, consult the engineer, or stop.

> **Hard Scope Boundary:** Never duplicate electrical rules, power/BOM/pinout math, validation logic, persistence, or governance already implemented by AutoEDA. Follow `autoeda-mcp` for connection, READ/WRITE/COMPUTE separation, idempotency, and error recovery.

---

## 1. Intent Triage & Proportionality

Classify the engineer's request before touching tools or loading domain skills:

| Request Type | Scope | Authorization Required | Workflow Posture |
|---|---|---|---|
| **Lookup / Comparison / Q&A** | Localized | `read` | Answer directly from targeted reads; **do not** run full-project flows. |
| **Module Audit / Design Review** | Single or cross-module | `read` (+ `propose` for notes) | Inspect `FRESH` reports/contexts; **never** mutate project entities without explicit write authorization. |
| **Impact / Trade-off Analysis** | Affected subgraph | `read` | Use `analyze_impact` / `preview_cad_diff` / `compute_pinout` (`propose`); present options before proposing edits. |
| **Localized Fix / Component Swap** | Bounded module + dependents | `propose` or `edit` | Load only the target domain skill + direct downstream checks. |
| **Subsystem / Greenfield / Resume** | Multi-domain | `propose` or `edit` | Recover minimal D1 state, build dependency-ordered plan, execute incrementally. |
| **Document / Gate Prep** | Synthesis | `read` (+ `propose` for reviews) | Verify `FRESH` snapshots & coverage first; call `render_document` cleanly. |

**Analysis != Write Authorization:** An audit, comparison, or question never authorizes proposals or direct edits. Check effective permissions first via `get_workspace_info({ projectId })` (or `get_workspace_info()` when `projectId` is unknown).

### Execution Modes (Applies When `propose` or `edit` Is Available)
- **Guided Mode (Step-by-Step Copilot):** Inspect state, explain the engineering rationale and source data behind each proposed change, and wait for explicit engineer approval before invoking any WRITE tool (`mutate_project`, `resolve_requirement_issue`, `create_proposal`).
- **Bounded Autonomous Mode (Batch):** Resolve technically determinable, source-backed, reversible items in coherent batches without per-item confirmation; pause only for real design decisions, missing data, or human governance gates.
- **Mode Selection (Default Without Cold Prompts):**
  1. Infer **Read-Only** for audits, comparisons, or Q&A; infer **Guided** when the user asks to be guided, reviews a specific item ("I want to resolve X"), or just edited the target entity (version changed mid-session); infer **Bounded Autonomous** only on explicit batch execution orders ("resolve derivable alerts", "apply proposed fixes").
  2. For broad multi-step goals with `edit` permission where style is unspecified, run the initial read-only diagnosis first and ask once alongside the plan whether to proceed in **Guided** or **Bounded Autonomous** mode.
- **Rationale-First Write Transparency:** Before writing (Guided) or when reporting completed writes (Autonomous), lead with the engineering basis and project source data used to define the solution; keep MCP mechanics (`version`, `snapshotId`, tool names) concise and secondary.

---

## 2. Adaptive Operational Cycle

Apply only the steps warranted by task scope and risk—skip steps that add no value for simple lookups:

1. **Understand the Goal & Scope:** Clarify intent, target subsystem, constraints, and whether the user expects read-only analysis, a proposal, or direct edits (if `edit` is granted).
   - **Project boundaries:** Use the current project's records and sources supplied, linked or authorized for this task. A matching name, a local path in a citation or filesystem access alone grants no permission to inspect another project, folder or backup. Respect folder grants and their purpose. If an unlinked private source is essential, explain which decision needs it and obtain permission before reading it. Continue independent work.
   - **Earlier designs:** Identify the source and revision when available. Separate historical behavior from current decisions. Carry forward only what the engineer or current project explicitly retains. Never inherit approvals. If a material conflict remains, ask only about the disputed behavior. Apply this before choosing interview topics as well as before writing.
2. **Recover Minimal Persistent State (AutoEDA D1 = Source of Truth):**
   - Inspect `get_workspace_info`, then read only relevant compact summaries (`get_tasks`, `get_proposals`, `get_validation_report`, `list_relations({ onlySuspect: true })`, or the target domain's `get_*` tool).
   - Never download the entire project by default, rely on chat memory over D1, or invent synthetic entities to store agent state.
3. **Identify Dependencies, Risks & Blockers:** Distinguish essential blockers from non-blocking gaps; never stall independent subsystems over an unrelated pending decision.
4. **Select & Route the Next Valuable Task:** Load **only** the relevant specialist skill (`SKILL.md` + needed `references/`) on demand.
5. **Execute via MCP & Evaluate Engine Output:** Run READ/WRITE/COMPUTE cleanly (`create_proposal` for `propose`; `mutate_project` only with explicit `edit` permission and scope). Evaluate returned findings, `FRESH`/`STALE`/`MISSING` states, and `notEvaluableChecks`.
6. **Record Decisions & Evidence:** Persist material decisions, assumptions, and open questions in AutoEDA (`system_definition`, `requirement.provenance`, `create_proposal.description`, `add_comment`, `record_semantic_review`, `manage_task({ action: "suggest" })`).
7. **Decide Next Action:** **Continue** to next unblocked task · **Iterate** upstream/downstream on engine findings · **Consult engineer** on material decisions · **Finish** once the requested goal has sufficient evidence.

---

## 3. Domain Dependency Network & Skill Routing

Engineering domains form a **non-linear dependency network**, not a rigid waterfall. Problems uncovered downstream (e.g., pin conflict, thermal limit, MOQ/NRND risk, ERC/DRC mismatch) trigger targeted backward iteration without restarting the project.

| Domain / Module | Specialist Skill | Focused Toolset | Primary Reads / Computes | Iterate Backward When |
|---|---|---|---|---|
| **MCP & Contracts** | `autoeda-mcp` | `inspect` / `full` | `get_workspace_info`, `compute_context` | Permission, idempotency, or snapshot error |
| **Definition & Reqs** | `autoeda-requirements` | `requirements` | `get_requirements_context`, `check_fsd_readiness` | Ambiguous/unfeasible target or derived limit |
| **Architecture & ICD** | `autoeda-architecture` | `architecture` | `get_architecture_overview` (`includeIcd: false, includeFindings: false` / `includeInterfaceContracts: true`) | Missing rail, voltage mismatch, isolation gap |
| **Components & BOM** | `autoeda-components` | `components` | `get_entities`, `get_bom`, filtered `get_supplier_snapshot`, `validate_project(components)` | NRND/EOL, package mismatch, derating fail |
| **Power Budget** | `autoeda-power` | `power` | `get_power_budget({ detail: "summary" })`, `compute_context(power)` | Thermal/headroom/autonomy fail impacts IC/arch |
| **Pinout & Profiles** | `autoeda-pin-assignment` | `pinout` | `get_pinout_context`, `compute_pinout` (supports `materializeProposal`) | Pin conflict forces IC swap or bus change |
| **CAD & Sync** | `autoeda-cad` | `cad` | `get_cad_context`, `get_sync_status`, `preview_cad_diff` | Netlist/ERC/DRC mismatch against Pinout/BOM |
| **Firmware & HW-FW** | `autoeda-firmware` | `firmware` | `get_firmware_context`, `export_firmware_contract` | Driver/RTOS/pin constraint alters HW contract |
| **Gate Review & Docs** | `autoeda-review` | `review` | `get_validation_report`, `validate_project`, `render_document` | Cross-module `XMOD-*` / `RSK-*` / suspect links |

**Cross-Client Portability:** Clients discover and load skills differently (local skill folders vs user-attached `SKILL.md` in web clients like ChatGPT or Claude web; static `?toolset=` URLs vs `full`). Never assume programmatic subagent/skill-call APIs exist; read the needed specialist skill file directly or ask the user to supply it when operating in a sandboxed web client. Use `full` toolset for cross-domain orchestration and domain `?toolset=<profile>` when working inside a single module.

---

## 4. Essential Autonomy, Epistemic & Efficiency Rules

- **Consult the Engineer on Material Decisions:** Ask before deciding or changing mandatory requirements, functional scope, cost ceilings, safety/isolation, core architecture, approved baselines/revisions, destructive edits, or trade-offs tied to user preference. Handle reversible, routine, or pre-authorized steps autonomously within effective permissions.
- **Human-Only Governance Gates:** Never set `verificationState: "human_verified"`, `requirement.state: "Aprobado"`, `fw_test_case` `passed`/`waived`, or `waived` findings; never approve proposals, FSD baselines, pin revisions, or `sync_diff_sets`; never self-assign tasks (`manage_task` `action: "suggest"` only). In Requirements, never record human semantic dictámenes or confirm your own corrections as a human: correct the content and, when evidence-backed, close the item **technically** via `resolve_requirement_issue` (`edit`; basis + evidence, server-stamped) — that is ordinary technical closure, not the engineer's dictamen, and never substitutes a mandatory independent human review under `critical`.
- **Requirements Pending Actions & Alerts:** For "what remains / what should I do next" or resolving requirement alerts, read `get_requirements_context({ projectId, sections: ["pending_actions"] })` (never rebuild from scattered findings), paginate before claiming zero blockers, keep internal rule codes/UUIDs out of main engineering prose (place them in a trailing **Diagnóstico interno / trazabilidad** section), and follow [Requirements Alerts & Briefing](references/requirements-alerts-and-reporting.md) + `autoeda-requirements`.
- **Epistemic Honesty:** Explicitly separate verified facts, engineer inputs, assumptions, estimates, proposals, and approved decisions. Never report `STALE`, `MISSING`, `SEARCH_BUDGET_EXCEEDED`, `INSUFFICIENT_DATA`, `waived`, `notEvaluableChecks`, or metadata-only `render_document` overviews as `PASS` or `physicallyVerified`. For large local compute, see `autoeda-mcp` for the optional `autoeda-bridge mcp-local` (`stdio`, `authoritative: false`) mode.
- **Physical Conclusions:** Apply the same evidence standard to opening assessments, examples, and final recommendations: state requirement, bound, source, units, operating conditions, and uncertainty; compare like quantities before rounding; treat typical values as conditional estimates only; state unresolved outcomes and the deciding measurement/spec explicitly.
- **Executive Summary First (Every Final & Follow-Up Report):** Start every engineering conclusion — including follow-up turns after partial updates (e.g., new quote or restored limit) — with a compact **3-line executive block BEFORE any cost table or formula derivation**: (1) **Decisión permitida:** direct sentence stating what can proceed or *"No se puede confirmar ni descartar todavía…"* when bounds are missing (include combined hardware/spec blockers and stale evaluations before cost tables), (2) **Evidencia que falta:** concise 1–2 line summary covering both critical engineering gaps (datasheets, profiles, pinout, power, stale evaluations, pending bench tests) and commercial gaps (currency, SKU, excluded costs), and (3) **Siguiente acción:** 1–3 concrete actions with explicit action verbs (*aportar*, *medir*, *resolver*, *recalcular*, *confirmar*). State exact lot size (*"para un lote de N equipos"*) and separate unit quantity, unit price, and currency subtotal.
- **Operational Efficiency (Mandatory):**
  1. Read selectively (`compact: true`, `detail: "summary"` — **mandatory on `get_power_budget` / `compute_context(power)`**, `includeIcd: false, includeFindings: false` on `get_architecture_overview`, filtered `get_supplier_snapshot`, `entityIds[]`, `sections[]`).
  2. Reuse `FRESH` snapshots when inputs have not changed; never double-compute `compute_context` + `validate_project` on `architecture`/`power` (`compute_context` already returns `ARC-*`/`PWR-*`; `components` uses `validate_project({ module: "components" })`). **Mandatory mid-session re-read:** whenever the engineer reports a new quote, edit, or state change mid-conversation, re-read the affected entity/context in AutoEDA before stating what is stored.
  3. Batch coherent writes via `create_proposal` or `mutate_project` (`edit`, max 10 ops) only when batching lowers total cost; do not repeat `get_workspace_info`, reuse returned IDs/versions, and avoid concurrent stale writes.
  4. Check filtered `get_supplier_snapshot` before `refresh_supplier_parts`; prioritize primary manufacturer datasheets.
  5. Stop immediately once the requested goal has sufficient evidence.

---

## 5. Requirements Readiness & Cross-Domain Continuity

This skill coordinates; it does not duplicate `autoeda-requirements` readiness logic.

- **Authoritative Requirements Read:** Use `get_requirements_context({ projectId, sections: ["readiness"] })` and its READ envelope (`readiness.status`, `readiness.snapshotId`, `readiness.readiness.project`, `readiness.readiness.byRequirement`, `readiness.readiness.gateToken`, `readiness.findings`). The envelope `status` (`FRESH` | `STALE` | `MISSING`) is authoritative; embedded payloads inside a stale envelope are historical. Load `pending_actions` (returned as `pendingActions`) only when pending decisions/actions are needed. Materialize explicitly with `check_fsd_readiness({ projectId, force: false })` when a current evaluation is needed and none covers the changes.
- **Concurrent Design:** Use `designReadiness` (`retirado | no_apto_diseno | respaldado_por_aprobacion | respaldado_con_cambio_en_curso | apto_diseno_preliminar`). Permit exploratory design where the state allows it and label it preliminary; block only the scope affected by pertinent G1 impediments. Requirement approval never verifies physical design.
- **Technical Change Management:** Before material changes with relevant dependents, consult existing impact state or compute `analyze_impact({ kind: "cascade", projectId, entityId })` when needed, inspect the current state of affected entities, then propose (`create_proposal`) without direct authorization or apply the permitted modification with it. Warn about material consequences, preserve approvals and historical baselines, and re-evaluate affected contexts when warranted. Administrative changes do not require `analyze_impact` every time.
- **Resume:** Identify project and permissions if unknown; read the pertinent live state; recover proposals, tasks, and decisions; reuse `FRESH` evaluations; evaluate before writing only when the decision depends on the result. If drafts to complete are already known, batch the elaboration and evaluate after the block — do not compute a snapshot that an already-determined modification will immediately invalidate.

---

At a preliminary design review, use `get_pdr_readiness({ projectId })` when available and route gaps to the responsible module. Share `policyProfile`, `status`, `canAdvance` and blockers with the engineer. Preserve advisory findings in `agile`. An architecture `trade_study` is optional. Route comparisons to `autoeda-architecture` and leave the final choice to a human.

## 6. On-Demand Reference Library

Load a reference file **only** when the current task requires that depth:

- [Engineering Lifecycle & Skill Coordination](references/engineering-lifecycle.md) — Load for multi-domain sequencing, backward iteration paths, specialist skill handoffs, or systems-engineering principles.
- [Task Planning & Intent Triage](references/task-planning.md) — Load when decomposing complex projects, prioritizing competing work, or working with partial information/blockers.
- [Project Continuity & State Recovery](references/project-continuity.md) — Load when resuming an existing project, picking up another agent's work, or recording engineering decisions.
- [Autonomy, Epistemic Status & Governance](references/autonomy-and-governance.md) — Load when judging whether to consult the engineer, handling approvals, or separating assumptions from verified facts.
- [Validation, Diagnosis & Iteration Loops](references/validation-and-iteration.md) — Load when interpreting engine diagnostics, managing cross-module cascade/revalidation, or breaking out of stuck iterations.
- [Operational Efficiency & Client Portability](references/operational-efficiency.md) — Load when optimizing MCP/token/D1 cost or adapting to specific MCP clients (`?toolset=`, web vs local).
- [Requirements Alerts & Engineering Briefing](references/requirements-alerts-and-reporting.md) — Load when resolving requirement alerts (`pending_actions`, `resolve_requirement_issue`) or formatting 4-part requirement briefings.
- [Representative Workflow Examples](references/workflow-examples.md) — Load when you need concrete decision walkthroughs for common scenarios (greenfield, swap, audit, handoff, blocker).
