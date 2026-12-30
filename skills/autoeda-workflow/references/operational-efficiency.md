# Operational Efficiency & MCP Client Portability

> Load this reference when minimizing token/MCP/D1/API cost on large projects or adapting workflow execution across different AI clients and environments.

## 1. Mandatory Resource Conservation Rules

Every unnecessary tool call consumes agent context tokens, Worker CPU, D1 rows read/written, or external supplier quota. Apply these rules continuously:

### 1.1 Selective Retrieval (Read Only What You Need)
- Start with `get_workspace_info({ projectId })` when `projectId` is known (1 call gives server, agent, project, and `projectPermission`).
- Keep `compact: true` and `detail: "summary"` on `get_entities`, `get_power_budget` (**defaults to `detail: "full"`** — always pass `detail: "summary"` or `onlyFindings: true` first), `get_architecture_overview` (pass `includeIcd: false, includeFindings: false` for topology, and `includeInterfaceContracts: true` instead of `detail: "full"` for bus contracts), `get_pinout_context`, `get_cad_context`, `get_firmware_context`, `get_tasks`, `get_validation_report`, and `check_fsd_readiness`.
- Fetch specific entities with `get_entities({ projectId, entityIds: [...] })` (up to 50 IDs) instead of paging all project entities.
- Pass `sections: [...]` to `get_requirements_context` (e.g., `["fsd"]` only unless reviews/validations/verifications are actually needed).
- Paginate with `limit`/`offset` only when `hasMore` is true and additional items are relevant.
- Never re-read static/unchanged data (or call `report_presence` repeatedly—it already throttles within 120 s).

### 1.2 Proportional Batching & Write Discipline
- **When batching saves cost:** Use `mutate_project` (`edit`, max 10 atomic operations with `tempId`/`$tempId` and a unique `idempotencyKey`) or `create_proposal` (`propose`, max 100 changes) when creating/updating coupled entities + relations together.
- **When single/localized operations are cheaper:** Do not bundle unrelated modules into a massive speculative batch just to reduce call count; if a single `submit_technical_evidence` or targeted `patch` resolves the task, prefer the simpler, lower-risk operation.
- **Use `dryRun: true` deliberately:** Run `dryRun: true` on complex multi-entity proposals/mutations with `$tempId` links or strict schema risks—not on trivial single-field edits where direct validation error feedback is cheaper.
- **Avoid redundant Read -> Write -> Read -> Validate cycles:** `mutate_project` returns the `MutationReceipt` (new `version`, project revision, invalidated modules). Do not immediately re-read the entity you just wrote unless resolving a `REVISION_CONFLICT`.

### 1.3 Proportional Validation & Compute
- Check materialized `get_*` / `get_validation_report` first; call `compute_context` or `validate_project` **only** when `MISSING`, `STALE`, or after writes that affect that module.
- Avoid double-computing the same module: `compute_context` on `architecture` or `power` already returns `ARC-*`/`PWR-*` findings — do **not** also call `validate_project` on that same module right afterward. Note that `compute_context` does **not** accept `module: "components"` (use `validate_project({ projectId, module: "components" })` for `COMP-*` and `compute_context({ module: "bom", boards, mode })` for the single target BOM lot/mode).
- Never call `validate_project({ force: true })` or global `validate_project` after every single entity edit—batch edits first, then compute the affected `module`.
- Use `analyze_impact` only when evaluating real cross-entity/replacement changes, not on routine additions with no dependents.

### 1.4 Proportional External Research
- Check filtered persisted commercial data via `get_supplier_snapshot({ projectId, entityId | lcscCode })` before spending live external lookups in `refresh_supplier_parts` (capped at 5 queries per call, keep `compact: true`, `bypassCache: false`, and `limit: 5` on `search`).
- Prioritize primary manufacturer datasheets and official errata/app notes over secondary aggregators. Do not re-research verified parameters already recorded with valid `provenance`.

### 1.5 Context, Output & Termination Discipline
- Load only the single domain skill and single reference file required for the active step.
- Keep responses and `add_comment` notes crisp—no multi-page plans or status recaps for localized tasks.
- **Termination rule:** Stop as soon as the user's goal is achieved with verifiable evidence. Never launch unrequested whole-project audits or speculative refactoring.

---

## 2. Client & Environment Portability

Different MCP + Agent Skills clients expose different runtime capabilities:

| Environment | Skill Loading & Execution Pattern | Workflow Adaptation |
|---|---|---|
| **Local CLI / IDE Agents** (Antigravity, Codex, Claude Code, Cursor, VS Code, OpenCode) | Skills installed on local disk (`SKILL.md`, `AGENTS.md`, `references/`); agent reads files on demand. | Load `autoeda-workflow/SKILL.md` first, then read only the needed `references/*.md` or specialist `<skill>/SKILL.md` when entering that domain. |
| **Multi-Agent / Subagent Runtimes** | Some runtimes support delegating isolated sub-tasks; others are strictly single-agent. | Never require programmatic skill-invocation APIs; treat specialist skills as on-demand instruction modules to read or summarize cleanly. |
| **Web / Connector Clients** (Claude web, ChatGPT web) | No local filesystem or CLI; skills are attached manually or referenced in chat. | Request the user to attach only the needed specialist `SKILL.md` / `references/` file rather than all 10 skills at once. |
| **Toolset-Scoped Connections** (`?toolset=<profile>`) | Connection exposes only that domain's tools (unknown toolset returns `400 UNKNOWN_TOOLSET`). | For single-domain sessions, work directly with that toolset; if a task crosses into an excluded domain, tell the user which `?toolset=` (or `full`) is required instead of inventing missing tools. |
