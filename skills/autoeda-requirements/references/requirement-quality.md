# Requirement Quality: Deterministic Rules vs Semantic Review

AutoEDA splits quality assurance into two complementary layers.

## 1. Deterministic Backend Rules (`check_fsd_readiness`)

| Rule | Severity | Check |
|---|---|---|
| `REQ-Q001` | `error` | Missing `system_definition` entity |
| `REQ-Q002` | `error` | `system_definition` missing `purpose` or `scope.included` |
| `REQ-Q003` | `error` | Unresolved blocking `openQuestions` |
| `REQ-Q004` | `error` | Missing or duplicate active requirement `code` |
| `REQ-Q005` | `error` | Broken or cyclic `parentId` hierarchy |
| `REQ-Q006` | `error` / `warning` | Missing `acceptance` or `verificationMethod` (`error` for `En revisión`/`Aprobado`) |
| `REQ-Q007` | `error` | `verification.status = passed` without `verificationMethod`, `result` and `evidence`, or `waived` without justification |
| `REQ-Q008` | `error` | `Aprobado` requirement with `provenance.kind = assumption` |
| `REQ-Q009` | `warning` | Missing `level`, `nature`, or `discipline` |
| `REQ-Q010` | `warning` | Missing structured `provenance` |
| `REQ-Q011` | `warning` | Provisional constraints, assumptions, or external interfaces |
| `REQ-Q012` | `warning` | `stakeholder_need` / `stakeholder_requirement` without derived requirements, or orphan system/subsystem requirements |
| `REQ-Q013` | `warning` | Heuristic detection of multiple clauses/semicolons (requires semantic review) |
| `REQ-Q014` | `info` | Traceability coverage summary or Power verification failures |
| `REQ-Q015` | `error` / `warning` | Conflicting quantitative bounds across specs/requirements (`error` if physically contradictory) |
| `REQ-Q016` | `warning` | Missing persisted semantic review or stale semantic review after requirement edit (`requirementVersion < version`) |
| `REQ-Q017` | `warning` | Active `system` or `subsystem` requirement not allocated/implemented by design artifacts (`related_to` excluded) |
| `REQ-Q018` | `warning` / `error` | Stakeholder validation / formal verification gaps or stale verification records |

## 2. Semantic Review (Agent + Human via `record_semantic_review`)

Evaluate requirements against the 9 ISO/IEC/IEEE 29148 quality characteristics (`necessary`, `appropriate`, `unambiguous`, `complete`, `singular`, `feasible`, `verifiable`, `correct`, `conforming`).
Persist observations using `record_semantic_review` (`outcome: "observed" | "pending"` for agents; only human engineers may record `"approved"` or `"rejected"`). Reviews automatically flag `isStale: true` if the requirement version increases afterward.
