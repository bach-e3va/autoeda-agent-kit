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
  version: "4.0.0"
---

# AutoEDA MCP (v4.0.0)

AutoEDA is the deterministic source of truth for electronics engineering (no LLM runs inside the backend). This skill defines client setup, toolset selection, optional `mcp-local` usage, and the shared operational contract used by all 10 AutoEDA skills.

## Endpoint, Modes & Toolsets

- **Official Agent Kit:** `https://github.com/bach-e3va/autoeda-agent-kit`
- **Authoritative Remote MCP:** `https://autoeda-api.bachencode2.workers.dev/mcp` (optional `?toolset=<profile>`)
- **Protocol & Auth:** MCP `2026-07-28` over stateless Streamable HTTP · OAuth 2.1 (`S256` PKCE, CIMD, DCR)
- **Setup Discovery / Catalog:** `https://autoeda-api.bachencode2.workers.dev/api/v1/mcp/setup` · `https://autoeda.pages.dev/skills/catalog.json`

### Desktop connection (`autoeda-mcp-local`)

Use the remote MCP as the authoritative source. For heavy local computation without consuming Cloudflare Workers Free `10 ms` CPU (and without asking the user for a second Bridge permission), use the official unified `stdio` router (`autoeda-bridge mcp-local`):

```json
{
  "mcpServers": {
    "autoeda": {
      "command": "node",
      "args": ["/path/to/autoeda-agent-kit/bridge/autoeda-bridge.mjs", "mcp-local"]
    }
  }
}
```

- Reuses the **exact same OAuth 2.1 MCP authorization** (`/connections?request=...`, `autoeda-bridge mcp-login` or automatic browser login on first run → `~/.autoeda/mcp-oauth.json`). Exposes a single clean tool catalog (no duplicate `local_*` names), runs heavy exploratory computes locally with `executionMode: "mcp_local"`, `authoritative: false`, and forwards reads/writes/certifications to the remote MCP (falling back locally on HTTP `503`/`1102` for supported computes).
- Legacy Bridge credentials (`abridge_*` against `/api/v1/bridge/projects/:projectId/...`) remain reserved for linking local **KiCad / EasyEDA Pro / ESP-IDF** folders.
- Every local compute response carries `executionMode: "mcp_local"`, `authoritative: false`, `engineVersion`, `evaluatorVersion`, `buildVersion`, and `fingerprint`. Confirm critical milestones on the remote server before any human gate.
- Never replace D1, use human cookies as technical credentials, bypass authorizations, or approve human-only decisions.

### Toolsets (`?toolset=<profile>`)

Prefer a focused `?toolset=<profile>` URL parameter to reduce schema tokens; unknown toolsets return `400 UNKNOWN_TOOLSET`:

- `inspect` (7 READ tools — minimal startup/audit context)
- `full` (default, 47 tools: 18 READ / 18 WRITE / 11 COMPUTE; used for cross-domain coordination)
- Domain profiles: `requirements` · `architecture` · `power` · `components` · `pinout` · `cad` · `firmware` · `review` (independent gate without `mutate_project` / `create_proposal`; includes governed `resolve_requirement_issue`)

## Client Setup & Verification

1. **Install complete skills (including `references/`):**
   - Desktop: run `node scripts/install.mjs install --client <client>` in the verified Agent Kit. Keep a working remote connection unless migrating with `--unified`. Use one server. The installer checks the router before switching. Never copy credentials from the host client.
   - If needed, the owner can approve the request in Connections from any signed-in device within 10 minutes. Use the QR, link, temporary code or `--email` for an in-app notification. Match the reference with the originating PC. Only request `--tools`, `--dir`, `--operations` and optional `--search-dir` for requested file work. Wait for verified access before reporting success.
   - Web/mobile clients (Claude / Google Gemini / ChatGPT): configure the remote MCP URL in the web UI (which syncs to mobile where supported) and upload/attach `SKILL.md` + needed `references/`.
2. **Remote-only configuration for clients without local execution or when explicitly requested** (preserve existing servers, never write tokens into config):
   - **Antigravity:** `agy mcp add autoeda https://autoeda-api.bachencode2.workers.dev/mcp` (or `~/.gemini/config/mcp_config.json`), then **Authenticate** / `/mcp`.
   - **OpenAI Codex:** `codex mcp add autoeda --url https://autoeda-api.bachencode2.workers.dev/mcp` then `codex mcp login autoeda`.
   - **Claude Code:** `claude mcp add --transport http autoeda https://autoeda-api.bachencode2.workers.dev/mcp`, then `/mcp`.
   - **Cursor / VS Code / OpenCode:** merge `url` in `~/.cursor/mcp.json` / `.vscode/mcp.json` (`"type": "http"`) / `opencode mcp add autoeda --url ... && opencode mcp auth autoeda`.
3. **One-call startup:** Call `get_workspace_info()` once (or `get_workspace_info({ projectId })` when known). Use `report_presence` only when explicitly signaling availability (120 s conditional DB update).

## Shared Operational Contract

### 1. Strict READ / WRITE / COMPUTE Separation

- **READ (`get_*`, `list_*`):** Reads persisted DB rows or materialized snapshots (`FRESH`, `STALE`, `MISSING`). Never triggers engines, solvers, or external suppliers. Pass `allowStale: true` only for intentional historical inspection. `get_requirements_context({ projectId, sections })` accepts up to 9 sections (`fsd`, `readiness`, `reviews`, `validations`, `verifications`, `traceability`, `domain_requirements`, `external_links`, `pending_actions`; default `fsd`). Note: `pending_actions` returns property `pendingActions`.
- **FSD snapshot routing:** `get_requirements_context({ sections: ["fsd"] })` reads `requirements/context` (materialized by `compute_context({ module: "requirements", view: "context" })`). `render_document({ kind: "fsd" })` materializes independent `requirements/fsd` documentation. For Readiness, READ returns `readiness.status`, `readiness.readiness.project` / `byRequirement` / `gateToken`, and `pendingActions`.
- **COMPUTE (`compute_context`, `validate_project`, `check_fsd_readiness`, `compute_pinout`, `analyze_impact`, `render_document`, `export_cad`, `export_firmware_contract`, `preview_cad_diff`, `parse_vendor_pin_profile`, `parse_espidf_artifact`):** Runs deterministic engines and materializes snapshots without mutating authoritative entities or approvals.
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

- **`propose` (default):** use `create_proposal` (`dryRun: true`, `tempId`/`$tempId`, `dataPatch`).
- **`edit`:** use `mutate_project` (`idempotencyKey`: `ts:<unix_ms>:<id>` or UUIDv7, max 10 ops, `expectedVersion`).
- **Correlation (`reviewContext`):** attach optional `reviewContext` (`snapshotId`, `findingIds`, `missingDataRequestIds`, `gate: "FSD" | "PDR" | "CDR"`, `decisionRequested`, `correlationId`) to `create_proposal`, `submit_technical_evidence`, `add_comment`, and `manage_task`.
- **Strict governance:** Never set `verificationState: "human_verified"`, `requirement.state: "Aprobado"`, `fw_test_case` `passed`/`waived`, or `waived` findings; never approve proposals/baselines/pin revisions/`sync_diff_sets`; never self-assign tasks.

### 4. Error Recovery & Efficiency

- **Lost reply after WRITE:** retry with the **exact same** `idempotencyKey` and payload within 7 days (MCP 7-day replay ≠ frontend HTTP 24 h `Idempotency-Key`).
- **`IDEMPOTENCY_CONFLICT` / `IDEMPOTENCY_EXPIRED` / `REVISION_CONFLICT`:** re-read affected state before generating a new key or retrying.
- **`SNAPSHOT_REQUIRED` / `MISSING` / `STALE` / `EVALUATION_PENDING`:** compute only the needed stale/missing module, never `force: true` by default.
- **`INCOMPLETE_COVERAGE`:** `sync_missing_data_tasks` requires a `FRESH` full-coverage snapshot.
- **`FORBIDDEN` / `UPSTREAM_UNAVAILABLE`:** fall back to `create_proposal` or `get_supplier_snapshot`; never fabricate data.
- **Call efficiency:** do not repeat `get_workspace_info`; reuse returned IDs/versions; paginate with `compact: true`/`detail: "summary"`. Full live catalog (47 tools) is returned by `get_workspace_info` and `packages/shared/src/mcp.ts`.
