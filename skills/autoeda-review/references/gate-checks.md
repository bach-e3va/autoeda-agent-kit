# Gate Checks & Independent Review Criteria

> Use this checklist when reviewing a project before freezing an FSD baseline, committing a schematic capture, or auditing an AI proposal.

## 1. Severity Taxonomy

- **Blocker:** Direct conflict between modules, safety/isolation violation, impossible power budget, missing `Vin_min`/`Vin_max` margin, unapproved/provisional assumption treated as final baseline, or a deterministic finding whose `gateImpact` blocks the gate under review (`block` on G1/G2/G3/G4 as applicable). Severity alone — including `error`-severity `REQ-Q*` or `XMOD-*` findings — is not a universal blocker: a finding may block G4 without blocking G2. Conversely, never relax safety or verification problems merely because they do not block G2.
- **Warning:** Weak traceability (`orphan` critical blocks/reqs), missing second-source AML on long-lead/sole-source parts, missing edge-case mode in power budget, or verification method misaligned with metric.
- **Observation:** Editorial clarity improvements, non-critical naming normalization, or optional test-point / bring-up convenience suggestions.
- **Convergence Gap Classes (Pre-Gate H1/H2/H3):** classify every gap explicitly as **`missing`** (required work absent), **`partial`** (present but incomplete against limits/evidence), **`contradicts`** (conflicts with a requirement, limit, or constitution boundary), or **`unrequested`** (orphan/out-of-scope block, part, or constraint — report for human justification or removal, never delete automatically). Always cite exact `entity.field` identities (never fabricate an unverified field) and verify each major subsystem has an independent bench test criterion before H2. Treat domain requirements-quality checklists as reviewer-owned unit tests of specification clarity; never mark checklist boxes passed on the human reviewer's behalf.

## 2. Cross-Module Audit Matrix

Check units and open bounds, load and temperature coverage, and evidence references independently. Permuting parts must preserve BOM totals and conflicts. A shared SKU or MPN cannot resolve conflicting manufacturer or package data. Leave affected prices unresolved pending reconciliation.

| Gate Axis | What to Cross-Check in AutoEDA |
|---|---|
| **Spec <-> Architecture** | Check active `allocates` or `implements` links in `list_relations` against the intended block, port, connection or bus in `get_architecture_overview`. Check the affected requirement IDs in `XMOD-017` separately from project status. A suspect or contextual link does not establish implementation. |
| **Architecture <-> Power** | Every active block voltage domain in `get_architecture_overview` maps to an existing rail in `get_power_budget` within tolerance and thermal headroom. |
| **Power / Spec <-> Components** | Critical ICs, FETs, capacitors, and protectors in `get_entities` (`component`) satisfy `ratings` (ROC vs AMR), `COMP-RATINGS`, `COMP-PROVENANCE`, `COMP-PKG-MISMATCH`, surge, temperature range, and `lifecycleStatus: "active"`. Use `get_bom` for quantities and fees. Inspect `get_supplier_snapshot` for history. Embedded data, `expiresAt: null`, `expired: false` alone or `accessStatus: NONE` cannot establish current stock. For procurement, require an unexpired matching observation with channel, `queryId`, `checkedAt`, item-level `LIVE` and `jlcpcbVerified: true` for JLCPCB. Check MOQ and stock separately. Request a new authorized lookup if needed. |
| **Verification Discipline** | No requirement claims `verification.status: "passed"` without non-empty `verification.evidence` and a valid `verificationMethod` (`analysis`, `test`, `inspection`, `demonstration`). |
| **Risk / Compliance** | Prioritize `risk` entities by **AIAG-VDA Action Priority (`H`/`M`/`L`, scale `1-10` or legacy `1-5`; `rpn` informative only)** and check `residualActionPriority`. Keep `compliance.physicallyVerified` strictly separate from human `waived` exemptions. |
| **Domain Pack Risks** | When applicable, check domain criteria in `autoeda-requirements/references/domains/` (battery, RF, motor, 24 V PLC, audio, USB-PD, medical, automotive). |

### Independent checks on the guidance

Treat skill instructions, project documentation and engine findings as claims to test. Compare relevant installed and published guidance with the repository, source evidence and an independent calculation. Try at least one case beyond the checklist. Examples include partially overlapping temperature windows, a reverse flow without a transmitter and a missing ground reference. Record disagreements, unsupported assumptions and the limits of each check. Preserve human decisions.

### Preliminary design review

Read `get_pdr_readiness({ projectId })` once per relevant project revision. Check the freshness of requirements, architecture, components, power, pinout, BOM, risks and cross-module evidence. Distinguish `no_evaluable` (incomplete evidence) from `bloqueado` (blockers). Report exceptions explicitly for `elegible_con_excepciones`. Even `elegible_limpia` requires human approval for a baseline.

Use `canAdvance` in context. The gate is advisory in `agile`. Project closure in `critical` also requires complete G4. Surface any informational notes about unjustified decisions without turning them into blockers. Never submit a `pdrGateToken` to approve a baseline or close a project.

## 3. Proposal Review Pattern

1. Call `get_proposals` (`proposalId`) to inspect exact JSON diff, affected entity IDs, and rationale.
2. Verify no existing comments (`list_comments`) or pending tasks (`get_tasks`) already supersede the change.
3. Leave concise, numbered review notes using `add_comment` referencing entity codes and deterministic check IDs—leaving final approval (`Approve` / `Reject`) strictly to the human reviewer in AutoEDA UI.

## Hardware campaigns and lot release

Use `get_campaign_status({ projectId, campaignId })` and `render_document({ projectId, kind: "vcrm", format: "json" })`. Check HWE.3 bring-up and critical reworks for EVT, HWE.4 coverage and outstanding critical retests for DVT, and factory tests, tooling and schematic changes for PVT. First-pass yield counts units passing without rework. Preserve `DATA_REQUIRED` for missing quantities.

Report phase closure separately from G4/SPL.2. Check the signed binding for the FSD, PDR and CDR baselines, VCRM hash, firmware build run and campaign. Readiness alone never proves release. Only a human can validate bench results, close a campaign or sign the lot release.
