---
name: autoeda-mcp
description: >-
  Connect an external AI agent to AutoEDA via remote MCP (Streamable HTTP + OAuth 2.1)
  or optional desktop `autoeda-bridge mcp-local` (stdio), select specialized toolsets
  (including `inspect`), and apply the READ/WRITE/COMPUTE, incremental DAG, idempotency,
  and governance contract.
license: MIT
compatibility: AutoEDA MCP >= 4.0.0 (Streamable HTTP + OAuth 2.1). Requires a server
  exposing the Readiness section of `get_requirements_context`.
metadata:
  author: AutoEDA
  version: "4.2.0"
---

# AutoEDA MCP

AutoEDA is the deterministic source of truth for electronics engineering (no LLM runs inside the backend). This skill defines client setup, toolset selection, optional `mcp-local` usage, and the shared operational contract used by all 10 AutoEDA skills.

## Endpoint, Modes & Toolsets

- **Official Agent Kit:** `https://github.com/bach-e3va/autoeda-agent-kit`
- **Authoritative Remote MCP:** `https://autoeda-api.bachencode2.workers.dev/mcp` (optional `?toolset=<profile>`)
- **Protocol & Auth:** MCP `2026-07-28` over stateless Streamable HTTP · OAuth 2.1 (`S256` PKCE, CIMD, DCR)
- **Setup Discovery / Catalog:** `https://autoeda-api.bachencode2.workers.dev/api/v1/mcp/setup` · `https://autoeda.pages.dev/skills/catalog.json`

### Desktop Router (`autoeda-bridge mcp-local`) & Setup

- **Remote MCP** is authoritative. Optional desktop `autoeda-bridge mcp-local` (`stdio`) reuses the **same OAuth 2.1 MCP token** (`~/.autoeda/mcp-oauth.json`), runs heavy exploratory computes locally (`executionMode: "mcp_local"`, `authoritative: false`), and forwards reads/writes/certifications to remote MCP. Legacy `abridge_*` Bridge credentials apply only to local KiCad/EasyEDA/ESP-IDF folders.
- **Client setup:** Quick remote add example: `agy mcp add autoeda https://autoeda-api.bachencode2.workers.dev/mcp` (for Codex, Claude Code, Cursor, VS Code, OpenCode, web clients, QR approval, and `mcp-local` JSON config, load [references/client-setup.md](references/client-setup.md) only during onboarding). Never write OAuth tokens into configs or replace D1.
- **One-call startup:** Call `get_workspace_info()` once (or `get_workspace_info({ projectId })` when known). Use `report_presence` only when explicitly signaling availability (120 s conditional DB update).

### Toolsets (`?toolset=<profile>`)

Prefer a focused `?toolset=<profile>` URL parameter to reduce schema tokens; unknown toolsets return `400 UNKNOWN_TOOLSET`:

- `inspect` (7 READ tools — minimal startup/audit context)
- `full` (default, 51 tools across 21 READ / 19 WRITE / 11 COMPUTE)
- Domain profiles: `requirements` · `architecture` · `power` · `components` · `pinout` · `cad` · `firmware` · `review` (independent gate without `mutate_project` / `create_proposal`; includes governed `resolve_requirement_issue`)

## Shared Operational Contract

### 1. Strict READ / WRITE / COMPUTE Separation

- **READ (`get_*`, `list_*`):** Reads persisted DB rows or materialized snapshots (`FRESH`, `STALE`, `MISSING`). Never refreshes snapshots or calls external suppliers. Pass `allowStale: true` only for intentional historical inspection. `get_requirements_context({ projectId, sections })` accepts up to 9 sections (`fsd`, `readiness`, `reviews`, `validations`, `verifications`, `traceability`, `domain_requirements`, `external_links`, `pending_actions`; default `fsd`). Note: `pending_actions` returns property `pendingActions`.
- **Preliminary design review (PDR)**. Use `get_pdr_readiness({ projectId })` in `requirements`, `review` or `full` when advertised. It combines existing snapshots, policy and baselines. It never refreshes inputs, approves a baseline or closes the project. If unavailable, report that limitation.
- **Fabrication and bench evidence.** When advertised, use `get_cdr_readiness({ projectId })` before fabrication. Use `render_document({ projectId, kind: "vcrm", format: "json" })` for current HWE.3 and HWE.4 evidence. Markdown and CSV are also available. Report missing evidence and required retests separately from waivers.
- **Hardware campaigns.** In `requirements`, `review` or `full`, list campaigns with `get_campaign_status({ projectId })` and pass `campaignId` for details. With edit permission and an authorized request, use `prepare_campaign` with `action: "draft"` and a `draft` object, or `action: "observe"` with `campaignId` and `observation`. Never assert bench outcomes, close campaigns, approve CDR or sign G4/SPL.2.
- **FSD snapshot routing:** `get_requirements_context({ sections: ["fsd"] })` reads `requirements/context` (materialized by `compute_context({ module: "requirements", view: "context" })`). `render_document({ kind: "fsd" })` materializes independent `requirements/fsd` documentation. For Readiness, READ returns `readiness.status`, `readiness.readiness.project` / `byRequirement` / `gateToken`, and `pendingActions`.
- **COMPUTE (`compute_context`, `validate_project`, `check_fsd_readiness`, `compute_pinout`, `analyze_impact`, `render_document`, `export_cad`, `export_firmware_contract`, `preview_cad_diff`, `parse_vendor_pin_profile`, `parse_espidf_artifact`):** Runs deterministic engines and materializes snapshots without mutating authoritative entities or approvals. Exception: `compute_pinout({ operation: "propose", materializeProposal: { enabled: true } })` requires `propose` permission and creates a `pending` human-review proposal from a `SOLVED` matrix (never auto-approved).
- **Incremental Free-Tier validation:** Use `validate_project({ projectId, execution: "incremental" })` to advance 1 dirty DAG module per invocation (1 compact D1 row per invalidated module, `evaluationStatus: "PARTIAL" | "COMPLETE"`). Use `get_validation_report({ projectId, detail: "actionable", ruleIds, entityIds, verdict })` to retrieve remediation and `missingDataRequestIds` without dumping raw subtrees.
- **WRITE (`mutate_project`, `create_proposal`, `add_comment`, `manage_task`, `record_semantic_review`, `resolve_requirement_issue`, `manage_external_requirement_links`, `refresh_supplier_parts`, `sync_missing_data_tasks`, `submit_technical_evidence`, `import_*`, `record_*`, `notify_revalidation`):** Persists audited changes atomically. Never runs global validation synchronously afterward.
- **`submit_technical_evidence` safety default:** Defaults to `applyDirectly: false` (creates a human proposal). Direct writes require `edit` permission **and** explicit `applyDirectly: true` (supports `expectedVersion` and `reviewContext`). For `power`, allowed keys match the v4.0.0 schema: `rating`, `thermal`, `battery`, `labThermal`, `ioElectrical`, `model`, `provenance`, `voltageOutV/Min/Max/Nom`, `currentMaxA`, `tolerancePct`, `sequenceOrder`.
- **Technical resolution (`resolve_requirement_issue`, WRITE/`edit` only):** Mandatory `expectedVersion` (or exact preconditions) and MCP `idempotencyKey` (7-day replay window). Only public MCP closure path for requirements; `record_semantic_review` never closes observations. Load [references/resolve-requirement-issue.md](references/resolve-requirement-issue.md) on demand before calling it.

### 2. Core v4.0.0 Semantics (Keep Four Axes Separate)

1. **Snapshot freshness:** `FRESH | STALE | MISSING` (only `FRESH` backs gates).
2. **Tetravalent verdict:** `overallVerdict` (`PASS | FAIL | DATA_REQUIRED | NOT_APPLICABLE`). Missing/NaN/non-finite inputs or `conditional` checks never become `PASS`.
3. **CSP pinout search:** `solverStatus` (`SOLVED | PROVEN_UNSAT | SEARCH_BUDGET_EXCEEDED | INSUFFICIENT_DATA`). `SEARCH_BUDGET_EXCEEDED` never equals `PROVEN_UNSAT`.
4. **Compliance & governance:** `compliance.physicallyVerified` is distinct from human `waived` exemptions and approvals; coverage splits into `evaluabilityRatio` and `passRate`. Risk entities use **AIAG-VDA 2019 Action Priority (`H | M | L`)** over `ratingScale: "1-5" | "1-10"` (`rpn` is informative only).

### 3. Batch Mutations, Correlation & Governance

- **`propose` (default):** use `create_proposal` (`dryRun: true`, `tempId`/`$tempId`, `dataPatch`). Write `title` and `description` in plain electronics engineering language for human review (state affected blocks, signals, rails, MPNs, electrical rationale, and impact — avoid internal storage/schema jargon like `D1`, `dataPatch`, `railId`, or raw JSON key names).
- **`edit`:** use `mutate_project` (`idempotencyKey`: `ts:<unix_ms>:<id>` or UUIDv7, max 10 ops, `expectedVersion`).
- **Correlation (`reviewContext`):** attach optional `reviewContext` (`snapshotId`, `findingIds`, `missingDataRequestIds`, `gate: "FSD" | "PDR" | "CDR"`, `decisionRequested`, `correlationId`) to `create_proposal`, `submit_technical_evidence`, `add_comment`, and `manage_task`.
- **Strict governance:** Never set `verificationState: "human_verified"`, `requirement.state: "Aprobado"`, `fw_test_case` `passed`/`waived`, or `waived` findings; never confirm a Trade Study or approve proposals, FSD/PDR baselines, pin revisions or `sync_diff_sets`; never self-assign tasks.

### 4. Error Recovery & Efficiency

- **Lost reply after WRITE:** retry with the **exact same** `idempotencyKey` and payload within 7 days (MCP 7-day replay ≠ frontend HTTP 24 h `Idempotency-Key`).
- **`IDEMPOTENCY_CONFLICT` / `IDEMPOTENCY_EXPIRED` / `REVISION_CONFLICT`:** re-read affected state before generating a new key or retrying.
- **`SNAPSHOT_REQUIRED` / `MISSING` / `STALE` / `EVALUATION_PENDING`:** compute only the needed stale/missing module, never `force: true` by default.
- **`INCOMPLETE_COVERAGE`:** `sync_missing_data_tasks` requires a `FRESH` full-coverage snapshot.
- **`FORBIDDEN` / `UPSTREAM_UNAVAILABLE`:** fall back to `create_proposal` or `get_supplier_snapshot`; never fabricate data.
- **Asymmetric defaults & anti-duplicate-compute (save tokens & Worker CPU):**
  - `get_power_budget` and `compute_context({ module: "power" })` default to **`detail: "full"`** — always pass `detail: "summary"` or `onlyFindings: true` first.
  - `get_architecture_overview` defaults to `includeIcd: true, includeFindings: true` — pass `includeIcd: false, includeFindings: false` for topology, `includeInterfaceContracts: true` for bus contracts without `detail: "full"`, and `findingsLimit`/`findingsOffset` to bound ERC output.
  - `compute_context` accepts `architecture | power | bom | pinout | cad | firmware | requirements` (**not** `components`, which uses `validate_project({ module: "components" })`). For `architecture` and `power`, `compute_context` already returns `ARC-*`/`PWR-*` — never follow it immediately with `validate_project` on the same module.
- **Call efficiency:** do not repeat `get_workspace_info`; reuse returned IDs/versions; filter `get_supplier_snapshot` by `entityId`/`lcscCode`; paginate with `compact: true`/`detail: "summary"`. Check `server.tools` and `server.toolsetCounts` from `get_workspace_info` for the selected profile.
