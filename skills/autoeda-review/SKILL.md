---
name: autoeda-review
description: >-
  Conduct independent engineering gate reviews across AutoEDA modules: combine
  deterministic checks (REQ-Q*, ARC-*, PWR-*) with cross-module semantic audits,
  classified findings, comments, and task suggestions without self-approving.
license: UNLICENSED
compatibility: Compatible with any MCP client supporting Streamable HTTP + OAuth 2.1.
metadata:
  author: autoeda
  version: "1.0.0"
---

# AutoEDA Independent Review & Gates

Perform structured, independent design reviews and pre-baseline gate checks in AutoEDA—distinguishing deterministic backend rule checks from semantic engineering judgment.

## 1. Mandatory Startup Sequence

1. Call `list_projects` and `agent_permissions` first.
2. Run all deterministic read checks before forming conclusions:
   - `get_fsd_context` and `check_fsd_readiness`
   - `get_architecture_overview`
   - `get_power_budget`
   - `list_entities` (`component`), `list_relations`, and `list_proposals`
3. Inspect existing discussions via `list_comments` and open work items via `list_tasks`.

## 2. Two-Layer Gate Model

1. **Layer A — Deterministic Backend Checks (Facts):**
   - `REQ-Q001..REQ-Q014` via `check_fsd_readiness`
   - `ARC-001..ARC-013` via `get_architecture_overview`
   - `PWR-001..PWR-022` via `get_power_budget`
2. **Layer B — Independent Semantic Engineering Audit (Judgment):**
   Verify cross-module consistency that deterministic checks cannot infer alone (see [Gate Checks & Severity Criteria](references/gate-checks.md)):
   - Do power rails and worst-case autonomy satisfy `REQ-*` battery/thermal/environment limits?
   - Do architecture interfaces, voltage domains, isolation barriers, and protections match applicable domain pack risks?
   - Do components in `list_entities` (`component`) have adequate derating, footprint/package compatibility, and non-obsolete lifecycle?
   - Are `state === "approved"` items truly backed by `verification` plans and non-ambiguous metrics (and never confused with `implementationStatus === "verified"`)?

## 3. Reporting Findings & Governance

- Classify every finding cleanly as **Blocker**, **Warning**, or **Observation** with exact entity codes (`REQ-xxx`, `BLK-xxx`, `PWR-xxx`), observed vs expected evidence, and recommended remediation.
- Publish actionable findings via `add_comment`, structured change candidates via `create_proposal`, or follow-up work via `suggest_task`.
- **Hard Boundary:** NEVER approve proposals, NEVER approve FSD baselines, NEVER flip `verification.result` to `"pass"` without explicit human test evidence, and NEVER self-assign tasks.
