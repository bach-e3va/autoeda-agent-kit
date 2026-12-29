# Requirement Quality: Deterministic Rules vs Semantic Review

AutoEDA splits quality assurance into two complementary layers: the deterministic engine (`req-rules-2.0.0`, `REQ-Q001..REQ-Q020` via `check_fsd_readiness`) and ISO/IEC/IEEE 29148 semantic review. Judge gates by `gateImpact`, not by severity alone. See [readiness-gates.md](readiness-gates.md) for G1–G4 procedure.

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

- **`REQ-Q003`:** Blocking open questions pending. A question closed by a current technical resolution (answer + typed evidence, registered on the current content) no longer counts; if the question text later changes, the resolution is stale and the question reopens. Blocking alone does not imply human-only: documentable data can be resolved by an authorized agent, preferences are interviewed.
- **`REQ-Q006`:** In `En revisión` or `Aprobado`, missing criterion/method yields `formal_missing`; in other active states, `draft_warning`. A prepared-for-G2 requirement (`Pendiente`, `En revisión` or `Aprobado` — including the implicit-transition path) of quantitative nature (`performance`, `electrical`, `environmental`, `mechanical`) without at least one mandatory structured spec yields `quantitative_spec_missing`; in `Borrador` it stays progressive elaboration and never blocks G1. A functional, behavior-verifiable requirement needs no artificial numeric bound. Severity alone does not decide approvability — use `gateImpact`.
- **`REQ-Q011`:** Provisional system conditions; a current technical resolution removes the pending item unless an effectively-critical requirement references it (reinforced control preserved).
- **`REQ-Q008`:** A structured TBR assumption requires a current technical resolution registered via `resolve_requirement_issue` (evidence + actor/hash stamped by the server) or human confirmation; a statement changed after resolving yields `stale_technical_resolution` and the uncertainty reopens. Under effective `critical`, technical resolution does not remove individual human acceptance. Legacy assumption provenance without structure may require restructuring; an invalid or drifted confirmation is not valid. Never rewrite historical provenance automatically to hide an assumption.
- **`REQ-Q010`:** Missing structured provenance, or `technical_doc`/`standard` provenance without an identifiable `reference` (`documented_without_reference`). Provenance records origin and evidence; it does not by itself prove correctness — never demand human `provenance.confirmed` for evidence-backed data.
- **`REQ-Q014`:** Failed Power verification results — not the global coverage summary. The finding may be informational in severity yet consequential for a specific gate.
- **`REQ-Q016`:** Semantic currency depends on the pertinent content fingerprint, not only on version increments. A resolved historical observation does not reopen automatically; a correction without an evidence-backed technical resolution is still `pending_confirmation`, a human decision. An agent technical resolution (basis + substantial evidence, via `resolve_requirement_issue`) yields `technically_resolved` **only while the resolver's fingerprint remains current**: a later material change makes it stale and the observation reopens as a single pending item, while administrative changes preserve it. Technical closure applies only to other agents' admissible observations — never human dictámenes/reviews — and never substitutes mandatory independent review under `critical`.
- **`REQ-Q017`:** Stakeholder validations — not the old allocation/implementation coverage concept.
- **`REQ-Q018`:** Formal verifications and their evidence — not specification approval.
- **`REQ-Q019`:** Informational coverage summary; its presence implies no blocking.
- **`REQ-Q020`:** `tbd_blocking` = unresolved open items with TBD marker and `blocking` distinct from false; `tbr_pending` = unresolved items with TBR marker or `blocking: false`. An item closed via `resolve_requirement_issue` with a current content hash no longer counts; if its note/marker/blocking changed after resolving, it reopens. Never swap a blocking TBD for a TBR, delete it, or degrade `blocking` to evade a decision.

## 3. Interpreting Findings

Consume, when present: `ruleId`, `subRule`, `category`, `stageApplicability`, `severity`, `entityIds`, `entityCodes`, `evidence`, `recommendation`, `gateImpact`, `resolutionOwner`, `allowedWaiverGates`, `findingKey`, `waived`, `waiverId`. `gateImpact` carries G1–G4 actions (`none | warn | confirmable_on_signoff | block | no_evaluable`); `resolutionOwner` is `agent_auto_fixable | agent_researchable | human_confirmation | human_decision | downstream_module`. Neither field authorizes inventing data or overriding human decisions. Use `allowedWaiverGates` as the backend-derived waiver capability (G3/G4 only, never G2, never for `REQ-Q008`/`REQ-Q020`, never under effective `critical`); agents never grant or revoke waivers, and `authorizedBy` is backend audit data, not an agent-supplied field.

## 4. Semantic Review (Agent + Human via `record_semantic_review`)

Evaluate requirements against the 9 ISO/IEC/IEEE 29148 quality characteristics (`necessary`, `appropriate`, `unambiguous`, `complete`, `singular`, `feasible`, `verifiable`, `correct`, `conforming`). Also review commercial part references in `title`, `description`, `acceptance`, and `verification.plan` against the project component catalog and `system_definition.constraints` (`advisoryCommercialReferences` offers deterministic read-only matches with field, term, component, and classification): distinguish a candidate part while selection is open from a documented compatibility constraint, preserve protocol/interface/performance obligations, and ignore historical mentions in `provenance`. A match is advisory only — it never blocks approval, removes components, changes links, or mutates requirements automatically. Persist observations using `record_semantic_review` (`outcome: "observed" | "pending"` for agents; only human engineers may record `"approved"` or `"rejected"` dictámenes). Agents with `edit` may close an observation **technically** only through `resolve_requirement_issue` (`kind: "semantic_review"`: basis + evidence ≥ 10 chars + `expectedVersion`), never by hand-setting `resolvesReviewIds`, outcomes, or `technicalResolution` in generic patches. Semantic currency follows the deterministic content fingerprint of the reviewed material — not version increments alone. An AI observation is assistive evidence, never the human independent semantic review; the backend determines `semanticReviewCurrent` and `independentReviewSatisfied`.

## Physical checks

For REQ-Q015, identify the same physical subject, point, reference, direction, role, aggregation and measurement window. Preserve actual mode, scenario, temperature and textual conditions. Check where obligations apply together, including shared temperature endpoints and constraints without a named mode. Different free-text descriptions may need human reconciliation. Review the cited bounds and spec IDs before changing any requirement. Verify the same conclusion when comparable limits are split between requirements. For steady DC power, check a common operating condition for all three quantities. A lower bound need not have a finite upper bound.

For I²C, `payloadBytes` excludes addressing. Each payload byte consumes nine clocks. `extraClocks` counts all non-payload clocks including addressing, with a minimum of nine clocks for a single addressed transfer. Include repeated addresses and register selection explicitly. Include bus-free intervals, stretching and other delays in `waitS`. At 400 kHz a single payload byte with minimum overhead takes at least 45 µs. For UART the independent requirement model assumes 8N1. Verify actual framing against the route.

Keep total ADC error inclusive of quantization. Energy profiles must cover the declared time window. A battery model at one temperature cannot demonstrate a temperature range.
