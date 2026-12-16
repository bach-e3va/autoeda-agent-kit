---
name: autoeda-mcp
description: >-
  Connect an external AI agent to AutoEDA via remote MCP (Streamable HTTP + OAuth 2.1),
  select specialized toolsets, and apply the v3 READ/WRITE/COMPUTE, batch mutation,
  idempotency, snapshot freshness, and recovery contract.
license: MIT
compatibility: AutoEDA MCP >= 3.3.0 (Streamable HTTP + OAuth 2.1). Requires a server
  exposing the Readiness section of `get_requirements_context`.
metadata:
  author: AutoEDA
  version: "3.5.0"
---

# AutoEDA MCP (v3)

AutoEDA is the deterministic source of truth for electronics engineering (no LLM runs inside the backend). This skill defines client setup, toolset selection, and the shared operational contract used by all 10 AutoEDA skills.

## Endpoint, Toolsets & Skills

- **Official Agent Kit:** `https://github.com/bach-e3va/autoeda-agent-kit`
- **Remote MCP Endpoint:** `https://autoeda-api.bachencode2.workers.dev/mcp` (optional `?toolset=<profile>`)
- **Protocol & Auth:** MCP `2026-07-28` over stateless Streamable HTTP · OAuth 2.1 (`S256` PKCE, CIMD, DCR)
- **Setup Discovery / Catalog:** `https://autoeda-api.bachencode2.workers.dev/api/v1/mcp/setup` · `https://autoeda.pages.dev/skills/catalog.json`

> Never launch a local MCP replacement, bypass OAuth, or access D1 directly.

### Toolsets (`?toolset=<profile>`)

Use a focused `?toolset=<profile>` URL parameter when working in a single domain to reduce schema tokens; unknown toolsets return `400 UNKNOWN_TOOLSET` without falling back to `full`:

- `full` (default, 47 tools: 18 READ / 18 WRITE / 11 COMPUTE; also used by `autoeda-workflow` for cross-domain coordination)
- `requirements` (`autoeda-requirements`) · `architecture` (`autoeda-architecture`) · `power` (`autoeda-power`) · `components` (`autoeda-components`) · `pinout` (`autoeda-pin-assignment`) · `cad` (`autoeda-cad`) · `firmware` (`autoeda-firmware`) · `review` (`autoeda-review`, independent gate without `mutate_project` / `create_proposal`; includes governed `resolve_requirement_issue`)

## Client Setup & Verification

1. **Install complete skills (including `references/`):**
   - `npx --yes skills@latest add bach-e3va/autoeda-agent-kit --copy -g -y` (or `node scripts/install.mjs install --client <client>`).
   - Web clients (Claude / ChatGPT): attach `SKILL.md` and needed `references/` in chat.
2. **Configure remote MCP safely** (preserve existing servers, never write tokens into config):
   - **Antigravity:** `agy mcp add autoeda https://autoeda-api.bachencode2.workers.dev/mcp` (or `~/.gemini/config/mcp_config.json`), then **Authenticate** / `/mcp`.
   - **OpenAI Codex:** `codex mcp add autoeda --url https://autoeda-api.bachencode2.workers.dev/mcp` then `codex mcp login autoeda`.
   - **Claude Code:** `claude mcp add --transport http autoeda https://autoeda-api.bachencode2.workers.dev/mcp`, then `/mcp`.
   - **Cursor / VS Code / OpenCode:** merge `url` in `~/.cursor/mcp.json` / `.vscode/mcp.json` (`"type": "http"`) / `opencode mcp add autoeda --url ... && opencode mcp auth autoeda`.
3. **One-call startup:**
   - Call `get_workspace_info()` once to verify identity, permissions, and projects (or `get_workspace_info({ projectId })` when `projectId` is already known).
   - Use `report_presence` only when explicitly signaling availability (120 s conditional DB update).

## Shared v3 Operational Contract

### 1. Strict READ / WRITE / COMPUTE Separation

- **READ (`get_*`, `list_*`):** Reads persisted DB rows or materialized snapshots (`FRESH`, `STALE`, `MISSING`). Never triggers engines, solvers, or external suppliers. Pass `allowStale: true` only when inspecting outdated snapshots intentionally (historical information only, never current approval evidence). `get_requirements_context({ projectId, sections })` admits up to nine sections (`fsd`, `readiness`, `reviews`, `validations`, `verifications`, `traceability`, `domain_requirements`, `external_links`, `pending_actions`; default `fsd`; never request all nine by default). `fsd`, `readiness`, and `traceability` are snapshot-backed; `pending_actions` merges materialized data with live sources and never recalculates the engine.
- **Requirements READ/COMPUTE envelopes:** READ — `get_requirements_context({ projectId, sections: ["readiness", "pending_actions"] })` returns `readiness.status`, `readiness.snapshotId`, `readiness.computedAt`, `readiness.engineVersion`, `readiness.sourceRevisions`, `readiness.currentRevisions`, `readiness.readiness.project`, `readiness.readiness.byRequirement`, `readiness.readiness.gateToken`, `readiness.findings`, and `pendingActions` (the section is `pending_actions`; the returned property is `pendingActions` — never document `response.pending_actions`). Do not assume `readiness.readiness` exists when no materialized snapshot is available. COMPUTE — `check_fsd_readiness({ projectId, force: false })` returns top-level `status`, `snapshotId`, `computedAt`, `engineVersion`, `readiness.project`, `readiness.byRequirement`, `readiness.gateToken`, `findings`. In both tools the envelope status is authoritative.
- **COMPUTE (`compute_context`, `validate_project`, `check_fsd_readiness`, `compute_pinout`, `analyze_impact`, `render_document`, `export_cad`, `export_firmware_contract`, `preview_cad_diff`, `parse_vendor_pin_profile`, `parse_espidf_artifact`):** Explicitly runs deterministic engines/parsers/exporters and materializes snapshots. Never mutates authoritative entities, approvals, or tasks.
- **WRITE (`mutate_project`, `create_proposal`, `add_comment`, `manage_task`, `record_semantic_review`, `resolve_requirement_issue`, `manage_external_requirement_links`, `refresh_supplier_parts`, `sync_missing_data_tasks`, `submit_technical_evidence`, `import_*`, `record_*`, `notify_revalidation`):** Persists audited changes atomically. Never runs global validation synchronously afterward.
- **Technical resolution (`resolve_requirement_issue`, WRITE/`edit` only, discriminated by `kind`):** `assumption` / `open_item` (evidence ≥ 3 plus typed linkage — `documented`→`reference`, `derived`→`sourceRefs`, `calculated`/`communicated_decision`→`extractedValue`; structured `field`s must be satisfied in the same atomic operation, e.g. `specToAdd`), `semantic_review` (evidence ≥ 10, closes only other agents' admissible observations as `technically_resolved` on the current fingerprint, never a human dictamen), `relation` (requires `expectedReviewedAt` + exact `expectedEndpointVersions`; revalidates by stamping `reviewedAt` with agent audit, never by delete-and-recreate), `system_question` (concrete `answer`, blocking preserved) / `system_condition` (status stays `provisional`, never agent `confirmed`), and the human-confirmation preparations `stakeholder_prepare` (`in_validation` only), `baseline_prepare` (candidate identity + proposed justification; creates no baseline; requires a `FRESH` materialized `requirements/overview` snapshot — materialize it first with `compute_context({ module: "requirements", view: "overview", force: false })`, because the WRITE never recomputes FSD and rejects `STALE`/`MISSING` overview snapshots) and `waiver_prepare` (requires a `FRESH` readiness snapshot; exact finding/gate eligibility checked; activates no waiver). The server stamps actor, date, and content/source hashes; clients never supply authority fields. **Mandatory concurrency contract:** every MCP call carries `idempotencyKey` (`ts:<unix_ms>:<id>` or UUIDv7) and the expected versions (`expectedVersion`; relation/stakeholder exact preconditions above) — same key + same payload replays the stored result without duplicate effects (reuse `mutation_receipts`, isolated by project/actor, 7-day expiry), same key + different payload conflicts `IDEMPOTENCY_CONFLICT`, expired keys conflict `IDEMPOTENCY_EXPIRED`. `propose`/`read` agents are denied by the permission gate — prepare a proposal instead. This tool is the **only** public MCP closure path: `record_semantic_review` (any permission) only records observations/pending reviews and its public schema excludes closure fields, and generic `mutate_project` patches carrying `technicalResolution`/`resolvedAt` are rejected (preserving an unchanged pre-existing resolution during unrelated edits is allowed). Per-variant argument reference (load only when calling this tool): [references/resolve-requirement-issue.md](references/resolve-requirement-issue.md).

### 2. Batch Mutations & Proposals

- With **`propose`** permission (default): submit coherent changes via `create_proposal` (supports `dryRun: true`, `tempId` / `$<tempId>`, `dataPatch`).
- With **`edit`** permission: use `mutate_project` with a unique timestamped `idempotencyKey` (`ts:<unix_ms>:<id>` or UUIDv7), `operations[]` (up to 10: `"create"` with `tempId`/`$tempId`, `"patch"` with `expectedVersion`, `"replace"`, `"create_relation"`, `"delete_relation"` with `expectedProjectRevision`), and optional `dryRun: true`.
- **Strict governance:** Never set `verificationState: "human_verified"`, never approve proposals/baselines/pin revisions/diff sets, never waive findings, and never self-assign tasks (`manage_task` with `action: "suggest"` only suggests; `action: "update_status"` updates already-assigned tasks). There are **no MCP tools** to approve requirements, confirm human assumptions, approve baselines, grant waivers, or change a project's `policyProfile` — these are human operations in the AutoEDA UI, and `authorizedBy` on waiver evidence is backend audit data, never an agent-supplied field. Agents may preserve pre-existing human data during legitimate administrative updates, but never grant new human decisions or record human semantic dictámenes (`approved`/`rejected`, or `resolvesReviewIds` as a human). Agent technical closure exists only through `resolve_requirement_issue` (observed-only semantic outcomes, evidence-gated, server-stamped) and never substitutes approvals, stakeholder decisions, independent critical reviews, baselines, or waivers.

### 3. Error Recovery & Idempotency

- **Lost reply after WRITE (`mutate_project`):** Do **not** blindly invent a new key. Retry with the exact same `idempotencyKey` and operations within the 7-day replay window (returns the original `MutationReceipt`), or inspect state with `get_entities` first.
- **`IDEMPOTENCY_CONFLICT`:** Same key used with different operations; generate a new `idempotencyKey` only after verifying project state.
- **`IDEMPOTENCY_EXPIRED`:** Key exceeded the 7-day validity window (rejected deterministically by timestamp even after physical receipt purge); inspect state before creating a new `idempotencyKey`.
- **`REVISION_CONFLICT`:** Re-read entity `version` / project `revisions.epoch` and re-evaluate before retrying.
- **Technical-resolution conflicts:** `resolve_requirement_issue` **does** carry a mandatory MCP `idempotencyKey` (same contract as `mutate_project` in §1 above). After a lost reply, retry with exactly the same key and same payload within the 7-day window to replay the stored result — never start an automatic sequence of reads, re-evaluations, and new writes, and never invent a new key blindly. On `IDEMPOTENCY_CONFLICT` (same key, different payload), `IDEMPOTENCY_EXPIRED`, or a version/epoch concurrency conflict, use the specific recovery above (`REVISION_CONFLICT`, already-resolved conflicts) and re-read only the affected entity before deciding; re-evaluate once per coherent block, not per resolution.
- **`SNAPSHOT_REQUIRED` / `MISSING` / `STALE`:** Run `compute_context` or `validate_project` for the affected module first.
- **`INCOMPLETE_COVERAGE`:** `sync_missing_data_tasks` requires a `FRESH` full-coverage snapshot; resolve blocking/partial checks or specify the complete evaluated module.
- **`FORBIDDEN`:** Use `create_proposal` instead of `mutate_project` when holding `propose`, or ask the user to authorize in `/connections`.
- **`UPSTREAM_UNAVAILABLE`:** External supplier API failed; check persisted observations via `get_supplier_snapshot` and never fabricate commercial data.
- **Idempotency contracts are distinct:** the MCP `idempotencyKey` on `mutate_project` (identical retry, 7-day replay window) is not the frontend HTTP `Idempotency-Key` contract (24 h). Never substitute one for the other. Structured G2/G3 conflict objects (`GateConflictDetails`) belong to the human REST governance operations; do not document them as returned by every MCP tool. Repeated concurrency conflicts on the same requirement follow the agent-side circuit breaker CB-4 in `autoeda-requirements`.
- **Call efficiency (all skills):** Do not repeat `get_workspace_info` when project, identity, and permissions are already established and still valid; request only the sections/entities you need (`sections`, `compact`, pagination) and prefer the specialized toolset for single-domain work. Reuse identifiers and versions returned by successful responses instead of re-reading an entity you just wrote; do not re-evaluate readiness after every individual resolution — evaluate once per coherent block, never with `force: true` by default, and never compute a snapshot that an already-planned write will immediately invalidate. There is no batch variant of `resolve_requirement_issue`: do not invent one, do not launch concurrent writes on the same entity with a stale version, and do not blindly retry a failed write (e.g. 1102) — replay it through its `idempotencyKey` or apply the specific recovery. Repeated concurrency conflicts on the same entity follow the circuit breaker in `autoeda-requirements` (CB-4).
- **Compatibility:** These skills require a server exposing the Readiness capabilities (`mcpMinVersion` 3.3.0); `resolve_requirement_issue` additionally requires a server catalog that actually lists it (47 tools). Against an older server, a stale client catalog, or a missing `readiness` section: report the incompatibility, do not rebuild G2/G3 eligibility by inference, do not use obsolete tools, and do not declare current results you cannot verify. A version number alone is not proof — a client may retain an old MCP catalog.

## Catalog Summary (47 Tools)

- **Workspace (2):** `get_workspace_info` (R), `report_presence` (W)
- **Entities & Collaboration (10):** `get_entities` (R), `list_versions` (R), `mutate_project` (W), `list_relations` (R), `list_comments` (R), `add_comment` (W), `get_proposals` (R), `create_proposal` (W), `get_tasks` (R), `manage_task` (W)
- **Requirements (5):** `get_requirements_context` (R), `record_semantic_review` (W), `resolve_requirement_issue` (W, `edit`), `manage_external_requirement_links` (W), `check_fsd_readiness` (C)
- **Contexts & Sourcing (7):** `get_architecture_overview` (R), `get_power_budget` (R), `get_bom` (R), `get_cad_context` (R), `get_firmware_context` (R), `refresh_supplier_parts` (W), `get_supplier_snapshot` (R)
- **Compute, Validation & Docs (7):** `compute_context` (C), `validate_project` (C), `get_validation_report` (R), `sync_missing_data_tasks` (W), `submit_technical_evidence` (W), `analyze_impact` (C), `render_document` (C)
- **Pinout & Profiles (5):** `get_pinout_context` (R), `compute_pinout` (C), `list_pin_profile_library` (R), `parse_vendor_pin_profile` (C), `import_vendor_pin_profile` (W)
- **CAD & Firmware (11):** `export_cad` (C), `record_cad_sync` (W), `preview_cad_diff` (C), `import_cad_diff` (W), `get_sync_status` (R), `notify_revalidation` (W), `import_cad_validation_report` (W), `export_firmware_contract` (C), `parse_espidf_artifact` (C), `import_espidf_artifact` (W), `record_firmware_build_run` (W)
