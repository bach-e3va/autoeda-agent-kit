# Readiness Gates G1–G4, Profiles and Human Governance

Load this reference when interpreting readiness, preparing requirements for approval, or handing work to the human engineer. All eligibility comes from the deterministic projection — never rebuild it locally from severities or finding counts.

## 1. Gates

| Gate | Responsibility |
|---|---|
| G1 | Readiness for preliminary design |
| G2 | Human approval of requirements |
| G3 | Baseline formalization |
| G4 | Compliance, alignment, and design-release conditions |

G1–G4 are engine-evaluated engineering conditions, not four persisted states or four mandatory administrative stages. A finding blocks a gate only when its `gateImpact` says so (`none | warn | confirmable_on_signoff | block | no_evaluable` per gate). Never infer a gate from `severity`, and never turn every warning into a blocker. Cross-module codes `XMOD-006`, `XMOD-007`, `XMOD-008`, `XMOD-014`, `XMOD-015`, `XMOD-016` belong to G4 compliance/alignment classification; they are not universal G2 blockers.

## 2. Profiles

Project `policyProfile` and per-requirement derived `effectiveProfile` take values `agile | standard | critical`. A requirement is raised to `critical` automatically by `nature: safety`, `nature: regulatory`, or `safetyCritical: true` (`profileOverriddenToCritical`). Agents can never downgrade criticality to evade controls, and must never recommend changing `policyProfile` merely to make blockers disappear — only the human owner changes the project policy.

## 3. READ vs COMPUTE Envelopes

Snapshot statuses are exactly `FRESH | STALE | MISSING` (`no_evaluable` is a derived engine state, not a snapshot state). The envelope status is authoritative in both tools; favorable embedded payloads inside a `STALE`/`MISSING` envelope are historical only.

READ — `get_requirements_context({ projectId, sections: ["readiness", "pending_actions"] })` (never recalculates; `fsd`, `readiness`, `traceability` are snapshot-backed; `pending_actions` merges materialized data with live sources):

```text
readiness.status          readiness.snapshotId       readiness.computedAt
readiness.engineVersion   readiness.sourceRevisions  readiness.currentRevisions
readiness.readiness.project
readiness.readiness.byRequirement
readiness.readiness.gateToken
readiness.findings        pendingActions
```

`readiness` wraps the snapshot envelope plus the report, which contains the `readiness` projection. When no materialized result exists, do not assume `readiness.readiness` is present. The section is named `pending_actions`; the returned property is `pendingActions` (never `response.pending_actions`).

COMPUTE — `check_fsd_readiness({ projectId, force: false })` (top-level paths):

```text
status  snapshotId  computedAt  engineVersion
readiness.project / .byRequirement / .gateToken
findings
```

## 4. Per-Requirement Derived States

Consume these fields from `RequirementReadinessItem`; do not reconstruct eligibility from severity classification.

`approvalReadiness`: `no_aplicable` (withdrawn/not applicable) · `no_evaluable` (no current sufficient evidence) · `aprobado_vigente` (approval recognized by the current projection) · `bloqueado_por_especificacion` (specification impediments) · `requiere_decision_humana` (needs human intervention) · `listo_para_aprobar_con_confirmaciones` (approvable once its explicit confirmations are applied) · `listo_para_aprobar` (prepared for human approval) · `en_preparacion` (not yet in review/approval conditions). Zero findings alone never means "ready": use the derived state plus `FRESH` envelope.

`designReadiness`: `retirado` · `no_apto_diseno` (G1 impediments on the affected scope) · `respaldado_por_aprobacion` · `respaldado_con_cambio_en_curso` (a modification exists versus a previous approval — never present it as approval of the new content) · `apto_diseno_preliminar` (exploration allowed, not approval-backed design). Block only the affected scope; one requirement's G1 impediment does not paralyze independent subsystems.

`approvalRecordState`: `none` · `approved_verified` (approval evidence matches current content; this is about approval evidence, not physical verification) · `approved_legacy_unknown` (historical approval whose provenance cannot be fully demonstrated — never invent author, date, or historical hash) · `drifted_since_approval`.

`complianceAndAlignmentStatus`: `incumplimiento_detectado` · `impactos_abiertos` · `pendiente_diseno_o_verificacion` · `alineado_y_verificado`. This type has **no** `no_aplicable` value; do not confuse it with `releaseAlignmentReadiness`, which can also express `no_evaluable`. Pending implementation or pending physical verification are not automatically specification errors.

Useful fields: `requirementId`, `version`, `currentSemanticHash`, `semanticHash`, `code`, `title`, `state`, `effectiveProfile`, `profileOverriddenToCritical`, `provenanceWarning`, `semanticReviewCurrent`, `independentReviewSatisfied`, `confirmableReviewIds`, `confirmableAssumptionIds`, `blockingRuleIds`, `humanDecisionRuleIds`, `confirmableRuleIds`, `warningRuleIds`, `waivedRuleIds`.

## 5. Project Projection (`readiness.project`)

`policyProfile`, `snapshotStatus`, `designReadiness`, `approvalReadiness`, `baselineReadiness`, `releaseAlignmentReadiness`, `complianceAndAlignmentStatus`, `counts`, `policyDriftRequirementIds`, `unapprovedRequirementIds`, `appliedWaiverIds`, `waiversApplied`, `alignmentDebt` (`suspectRelationCount`, `suspectRelationIds`, `unverifiedApprovedCount`, `crossModuleStatus`), and `unbaselinedApprovedDelta` — an **object** (`hasLatestBaseline`, `newApprovedRequirementIds`, `modifiedApprovedRequirementIds`, `hasDelta`), not a number. G2/G3 readiness is not G4 closure: keep open impacts visible and resolve them in their owning modules.

## 6. Lifecycle, Promotion and G2 Approval

Persisted `state` values: `Borrador | Pendiente | En revisión | Aprobado | Rechazado | Obsoleto` (`Pendiente de revisión` is a visual label only).

1. Prepare technical content (in `Borrador` while still being drafted).
2. Promote to `Pendiente` what is finished and authorized for review, grouped with the pertinent writes. A blocker-free `Borrador` is normally classified `en_preparacion` — **never require `listo_para_aprobar` before promotion** (circular dependency).
3. Evaluate readiness after the block (`check_fsd_readiness`, `force: false`); an earlier evaluation only when the decision needs it.
4. Correct agent-fixable findings within the SKL-03 budget, closing technically resolvable items (assumptions, open items, semantic observations, suspect relations) via `resolve_requirement_issue` with evidence; re-evaluate once and hand prepared requirements plus only real human decisions to the human.

Formal G2 approval is human-only (AutoEDA UI). In `agile`/`standard`, a `Pendiente` requirement may be approved through the composite operation (`includeImplicitReviewTransition`, `resolvedSemanticReviewIds`, `confirmedAssumptionIds`, `expectedVersion`, `expectedSemanticHash`) when eligible — these fields describe the human operation, they do not authorize an agent to invoke it. `critical` requirements require explicit review start (`En revisión`), prior individual confirmations when applicable, current human semantic review with independence, and human approval. Never promise implicit-transition approval for a critical requirement.

## 7. Assumptions vs Open Items

`assumptions[]` items (max 20, stable unique `id` within the requirement, `statement` 1–1000 chars):

```json
{ "id": "assumption-01", "statement": "Se propone una temperatura máxima de operación de 60 °C, pendiente de confirmación del ingeniero.", "status": "TBR" }
```

Schema: `{ id, statement, status: 'TBR' | 'confirmed', confirmedBy?, confirmedAt?, confirmedStatementHash?, technicalResolution? }`. No `justification` property exists on items. Confirmation metadata is written by human governance only and is valid when the statement hash and confirmation metadata match. `technicalResolution` (basis, evidence, reference?, `resolvedBy/Type`, `resolvedAt`, `statementHash`, note?) is a different act, stamped only by `resolve_requirement_issue`; a current technical resolution removes the item from `confirmableAssumptionIds` and REQ-Q008 in `agile`/`standard`, but not under effective `critical`. Never set either record through generic patches. (The 60 °C above is illustrative, not project data.)

`openItems[]` items (max 30): `{ id, field? (max 80), marker: 'TBD' | 'TBR', note (1–1000), blocking (default true), resolvedAt?, technicalResolution? }`. Never invent `status`, `description`, `confirmedBy`, or `value` here. Agents must not delete or degrade a blocking TBD, nor set `resolvedAt`/`technicalResolution` through generic patches; a technically determinable item is resolved only via `resolve_requirement_issue` with evidence and basis, which stamps `resolvedAt` and the content hash server-side. Items needing a real design decision remain open for the engineer.

Do not confuse `assumptions[].status: 'TBR'` with `openItems[].marker: 'TBR'`: `confirmableAssumptionIds` identifies `assumptions[]` elements only. G2 does not automatically resolve every TBR.

`system_definition` equivalents (`openQuestions[]` with `blocking`/`resolved`/`resolution`, and provisional `constraints[]`/`assumptions[]`/`externalInterfaces[]` with `status`) accept the same typed `technicalResolution` via `resolve_requirement_issue` kinds `system_question` (concrete `answer`, blocking preserved) and `system_condition` (status stays `provisional`, never `confirmed` by an agent). REQ-Q003/Q011 treat a current technical resolution as resolved, a stale one (question/condition text changed, or a fingerprinted source changed) as pending again, and keep reinforced control when an effectively-critical requirement references the condition. Generic patches can neither stamp `technicalResolution` nor confirm/resolve these items.

`provenance` admits `kind`, `reference`, `issuer`, `section`, `revision`, `date`, `confirmed`, `note`; `technical_doc` and `standard` require `reference`. The current schema rejects `provenance.kind = assumption` combined with `provenance.confirmed = true` — structured confirmation goes through `assumptions[]`, never through manually setting that boolean.

## 8. Independent Review and Findings

An AI review is assistive evidence; it is **not** the human independent semantic review. The backend determines `semanticReviewCurrent` and `independentReviewSatisfied`; agents cannot declare a human control satisfied when the engine does not recognize it. Semantic currency depends on the pertinent content fingerprint, not only on version increments; a resolved historical observation does not reopen automatically. An evidence-backed agent correction closed via `resolve_requirement_issue` becomes `technically_resolved` (ordinary technical closure) **only on the content it was registered on** — a later material change makes it stale and the observation returns to `pending_confirmation` as a single pending item; without that resolution it likewise remains a human decision. `record_semantic_review` (any permission, including `edit`) never closes observations: the only public MCP closure path is `resolve_requirement_issue`. Neither state satisfies a mandatory independent human review, which the engine still tracks separately under `critical`.

Consume finding fields when present: `ruleId`, `subRule`, `category`, `stageApplicability`, `severity`, `entityIds`, `entityCodes`, `evidence`, `recommendation`, `gateImpact`, `resolutionOwner`, `allowedWaiverGates`, `findingKey`, `waived`, `waiverId`.

`resolutionOwner`: `agent_auto_fixable` (fix only with sufficient information and permission) · `agent_researchable` (investigate verifiable sources) · `human_confirmation` (present evidence to the human) · `human_decision` (formulate a concrete decision with alternatives and consequences) · `downstream_module` (route remediation to the owning module). This classification never authorizes inventing data or overriding human decisions.

## 9. Waivers (G3/G4 only)

Use `allowedWaiverGates` as the backend-derived capability; never rebuild waiver policy from a local rule list. Waivers apply only to G3/G4, never to G2; never to `REQ-Q008` or `REQ-Q020`; and not when the effective policy is `critical`. They bind to the authoritative `findingKey`, are time-limited, revocable, and keep authorization/revocation history. Evidence records justification, risk assessment, authorizer, and expiry — `authorizedBy` is backend audit data, never a field an agent may supply to claim human authority. An agent may identify a possible exception and explain its implications, but never grant or revoke it. A waiver does not remove the underlying physical problem nor equal a passed verification.

## 10. Changes After Approval and Baselines

Editing an approved requirement (verified in `apps/api/src/services/entities.ts`): an administrative change with equal material fingerprint keeps `Aprobado`; a technical change with a different fingerprint normally opens `En revisión`; an explicit technical change requesting `Borrador` may return to `Borrador`. Historical receipts and baselines are preserved. Do not claim administrative changes cause zero invalidations of any kind — normal versioning and snapshot invalidation may still apply — but avoid unjustified semantic invalidations. Approval evidence and snapshot freshness are separate axes: a requirement can keep a verified approval while snapshots become `STALE` after unrelated edits.

`baselineReadiness`: `no_aplicable | no_evaluable | bloqueada | elegible_con_excepciones | elegible_limpia` (formalized through G3; never use the legacy `listo_para_baseline`). In `standard` and `critical`, G3 additionally requires the applicable independent human semantic review and current stakeholder validation. `agile` does not require those profile controls, but all other checks still apply. The engine may admit certain authorized exceptions outside `critical`; agents never grant them. Approved-but-unbaselined changes are reported by `unbaselinedApprovedDelta`; open G4 impacts stay visible without blocking G3 filing semantics defined by the engine.

## 11. Unknown Information

Query errors, partial sources, and missing data are unknown — never zero problems and never favorable evidence. Report `sourcesStatus` and `partialErrors` as they are, and state which scope could not be evaluated.
