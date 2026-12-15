# Requirement Quality: Deterministic Rules vs Semantic Review

AutoEDA splits quality assurance into two complementary layers: the deterministic engine (`req-rules-1.3.0`, `REQ-Q001..REQ-Q020` via `check_fsd_readiness`) and ISO/IEC/IEEE 29148 semantic review. Judge gates by `gateImpact`, not by severity alone. See [readiness-gates.md](readiness-gates.md) for G1–G4 procedure.

## 1. Deterministic Rule Catalog (`REQ-Q001..REQ-Q020`)

| Rule | Check |
|---|---|
| `REQ-Q001` | Missing main system definition |
| `REQ-Q002` | Incomplete system definition: purpose or included scope |
| `REQ-Q003` | Unresolved blocking open questions |
| `REQ-Q004` | Missing or duplicate requirement codes among active requirements |
| `REQ-Q005` | Graph integrity: invalid or cyclic parent hierarchy and invalid dependencies |
| `REQ-Q006` | Missing acceptance criterion or verification method |
| `REQ-Q007` | Verification state without result, evidence, or applicable justification |
| `REQ-Q008` | Unconfirmed assumptions, unstructured legacy assumptions, or invalid/drifted confirmations |
| `REQ-Q009` | Missing nature, level, or discipline |
| `REQ-Q010` | Missing structured provenance |
| `REQ-Q011` | Provisional constraints, assumptions, or interfaces in the system definition |
| `REQ-Q012` | Insufficient real traceability: needs without derivatives, orphan requirements, or inconsistent relations |
| `REQ-Q013` | Heuristic suspicion of composite requirements; requires semantic interpretation |
| `REQ-Q014` | Failed Power verifications |
| `REQ-Q015` | Quantitative contradictions between specifications and pertinent conditions |
| `REQ-Q016` | Effective state of semantic reviews and their resolutions |
| `REQ-Q017` | Stakeholder validations rejected or potentially stale |
| `REQ-Q018` | Stale formal verification evidence, or implemented requirements pending passed verification |
| `REQ-Q019` | Informational summary of real coverage per stage |
| `REQ-Q020` | Open TBD/TBR items pending resolution or confirmation |

Subrules (do not invent others):

```text
REQ-Q006:formal_missing        REQ-Q006:draft_warning
REQ-Q008:unconfirmed_assumption
REQ-Q008:unstructured_legacy_assumption
REQ-Q008:invalid_or_drifted_confirmation
REQ-Q009:missing_nature        REQ-Q009:missing_level_or_discipline
REQ-Q012:unlinked_or_orphan    REQ-Q012:invalid_relation_direction
REQ-Q016:rejected              REQ-Q016:open_observation
REQ-Q016:pending_confirmation  REQ-Q016:stale_or_unknown
REQ-Q017:rejected              REQ-Q017:stale
REQ-Q018:stale_verification    REQ-Q018:implemented_unverified
REQ-Q020:tbd_blocking          REQ-Q020:tbr_pending
```

Cross-module codes `XMOD-006`, `XMOD-007`, `XMOD-008`, `XMOD-014`, `XMOD-015`, `XMOD-016` are interpreted within G4 compliance/alignment classification. They are not universal G2 blockers; use each finding's `gateImpact`.

## 2. Rule Precisions

- **`REQ-Q006`:** In `En revisión` or `Aprobado`, missing criterion/method yields `formal_missing`; in other active states, `draft_warning`. Severity alone does not decide approvability — use `gateImpact`.
- **`REQ-Q008`:** A structured TBR assumption requires confirmation; legacy assumption provenance without structure may require restructuring; an invalid or drifted confirmation is not valid. Never rewrite historical provenance automatically to hide an assumption.
- **`REQ-Q014`:** Failed Power verification results — not the global coverage summary. The finding may be informational in severity yet consequential for a specific gate.
- **`REQ-Q016`:** Semantic currency depends on the pertinent content fingerprint, not only on version increments. A resolved historical observation does not reopen automatically; a correction pending confirmation is still a human decision.
- **`REQ-Q017`:** Stakeholder validations — not the old allocation/implementation coverage concept.
- **`REQ-Q018`:** Formal verifications and their evidence — not specification approval.
- **`REQ-Q019`:** Informational coverage summary; its presence implies no blocking.
- **`REQ-Q020`:** `tbd_blocking` = unresolved open items with TBD marker and `blocking` distinct from false; `tbr_pending` = unresolved items with TBR marker or `blocking: false`. Never swap a blocking TBD for a TBR to evade a human decision.

## 3. Interpreting Findings

Consume, when present: `ruleId`, `subRule`, `category`, `stageApplicability`, `severity`, `entityIds`, `entityCodes`, `evidence`, `recommendation`, `gateImpact`, `resolutionOwner`, `allowedWaiverGates`, `findingKey`, `waived`, `waiverId`. `gateImpact` carries G1–G4 actions (`none | warn | confirmable_on_signoff | block | no_evaluable`); `resolutionOwner` is `agent_auto_fixable | agent_researchable | human_confirmation | human_decision | downstream_module`. Neither field authorizes inventing data or overriding human decisions. Use `allowedWaiverGates` as the backend-derived waiver capability (G3/G4 only, never G2, never for `REQ-Q008`/`REQ-Q020`, never under effective `critical`); agents never grant or revoke waivers, and `authorizedBy` is backend audit data, not an agent-supplied field.

## 4. Semantic Review (Agent + Human via `record_semantic_review`)

Evaluate requirements against the 9 ISO/IEC/IEEE 29148 quality characteristics (`necessary`, `appropriate`, `unambiguous`, `complete`, `singular`, `feasible`, `verifiable`, `correct`, `conforming`). Persist observations using `record_semantic_review` (`outcome: "observed" | "pending"` for agents; only human engineers may record `"approved"` or `"rejected"`, nor use `resolvesReviewIds`). Semantic currency follows the deterministic content fingerprint of the reviewed material — not version increments alone. An AI observation is assistive evidence, never the human independent semantic review; the backend determines `semanticReviewCurrent` and `independentReviewSatisfied`.
