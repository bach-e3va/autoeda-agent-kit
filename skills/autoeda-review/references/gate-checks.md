# Gate Checks & Independent Review Criteria

> Use this checklist when reviewing a project before freezing an FSD baseline, committing a schematic capture, or auditing an AI proposal.

## 1. Severity Taxonomy

- **Blocker:** Direct conflict between modules, safety/isolation violation, impossible power budget, missing `Vin_min`/`Vin_max` margin, unapproved/provisional assumption treated as final baseline, or a deterministic finding whose `gateImpact` blocks the gate under review (`block` on G1/G2/G3/G4 as applicable). Severity alone — including `error`-severity `REQ-Q*` or `XMOD-*` findings — is not a universal blocker: a finding may block G4 without blocking G2. Conversely, never relax safety or verification problems merely because they do not block G2.
- **Warning:** Weak traceability (`orphan` critical blocks/reqs), missing second-source AML on long-lead/sole-source parts, missing edge-case mode in power budget, or verification method misaligned with metric.
- **Observation:** Editorial clarity improvements, non-critical naming normalization, or optional test-point / bring-up convenience suggestions.

## 2. Cross-Module Audit Matrix

| Gate Axis | What to Cross-Check in AutoEDA |
|---|---|
| **Spec <-> Architecture** | Every functional/interface requirement in `get_requirements_context` traces to >= 1 block/connection in `get_architecture_overview` via `list_relations`. |
| **Architecture <-> Power** | Every active block voltage domain in `get_architecture_overview` maps to an existing rail in `get_power_budget` within tolerance and thermal headroom. |
| **Power / Spec <-> Components** | Critical ICs, FETs, capacitors, and protectors in `get_entities` (`component`) satisfy `ratings` (ROC vs AMR), `COMP-RATINGS`, `COMP-PROVENANCE`, `COMP-PKG-MISMATCH`, surge, temperature range, and `lifecycleStatus: "active"`; `get_bom` + `get_supplier_snapshot` confirm non-expired availability, MOQ, and `economic` vs `standard` fees. |
| **Verification Discipline** | No requirement claims `verification.status: "passed"` without non-empty `verification.evidence` and a valid `verificationMethod` (`analysis`, `test`, `inspection`, `demonstration`). |
| **Risk / Compliance** | Prioritize `risk` entities by **AIAG-VDA Action Priority (`H`/`M`/`L`, scale `1-10` or legacy `1-5`; `rpn` informative only)** and check `residualActionPriority`. Keep `compliance.physicallyVerified` strictly separate from human `waived` exemptions. |
| **Domain Pack Risks** | When applicable, check domain criteria in `autoeda-requirements/references/domains/` (battery, RF, motor, 24 V PLC, audio, USB-PD, medical, automotive). |

## 3. Proposal Review Pattern

1. Call `get_proposals` (`proposalId`) to inspect exact JSON diff, affected entity IDs, and rationale.
2. Verify no existing comments (`list_comments`) or pending tasks (`get_tasks`) already supersede the change.
3. Leave concise, numbered review notes using `add_comment` referencing entity codes and deterministic check IDs—leaving final approval (`Approve` / `Reject`) strictly to the human reviewer in AutoEDA UI.
