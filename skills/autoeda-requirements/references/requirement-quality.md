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
| `REQ-Q006` | `error` / `warning` | Missing `acceptance` or `verificationMethod` (`error` for `En revisión`/`Aprobado`/`Verificado`) |
| `REQ-Q007` | `error` | `Verificado` or `verification.status = passed` without `result` and `evidence` |
| `REQ-Q008` | `error` | `Aprobado` requirement with `provenance.kind = assumption` |
| `REQ-Q009` | `warning` | Missing `level`, `nature`, or `discipline` |
| `REQ-Q010` | `warning` | Missing structured `provenance` |
| `REQ-Q011` | `warning` | Provisional constraints, assumptions, or external interfaces |
| `REQ-Q012` | `warning` | `user_need` without derived requirements, or orphan system/subsystem requirements |
| `REQ-Q013` | `warning` | Heuristic detection of multiple clauses/semicolons (requires semantic review) |
| `REQ-Q014` | `info` | Traceability coverage summary or Power verification failures |

## 2. Semantic Review (Agent + Human)

The backend never claims a semantic `PASS`. During review, check for:
- **Ambiguity:** vague words ("fast", "reliable", "compact", "user-friendly", "low cost").
- **Atomicity:** one requirement per verifiable behavior or constraint; split combined requirements.
- **Contradictions:** e.g., ultra-low cost ceiling conflicting with automotive temperature grade and IP68 enclosure.
- **Completeness:** missing fault modes, startup/brownout behavior, ESD/EMC, or calibration requirements.

Present semantic findings clearly as **observations/proposals** for the human engineer to decide.
