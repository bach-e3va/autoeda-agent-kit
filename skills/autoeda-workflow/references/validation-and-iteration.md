# Validation, Diagnosis & Iteration Loops

> Load this reference when interpreting deterministic AutoEDA checks, tracing cross-module cascades, deciding when to re-validate, or breaking out of unproductive retry loops.

## 1. Two-Layer Engineering Validation Authority

1. **AutoEDA Deterministic Engine (`@autoeda/engineering`):** Authoritative for modeled structural, traceability, electrical-contract, and consistency checks within its scope:
   - Requirements & FSD: `REQ-Q001..REQ-Q020` (`req-rules-2.0.0`, `check_fsd_readiness`)
   - Architecture & ICD: `ARC-001..ARC-023` (`get_architecture_overview` / `compute_context({ module: "architecture" })`)
   - Components & BOM: `COMP-001..COMP-007`, `COMP-PKG-MISMATCH`, `COMP-RATINGS`, `COMP-PROVENANCE`, `BOM-001..BOM-005`, `BOM-LIBTYPE-UNKNOWN`, `BOM-MODE-COMPAT`
   - Power: `PWR-001..PWR-036` (`get_power_budget` / `compute_context({ module: "power" })`)
   - Pinout: `PIN-001..PIN-026` (`pin-rules-2.4.0` via `compute_pinout({ operation: "evaluate", ... })`)
   - CAD & Firmware: `CAD-001..CAD-015`, `FW-001..FW-016`
   - Risks & Cross-Module: `RSK-001..RSK-004` (AIAG-VDA Action Priority `H/M/L`), `XMOD-001..XMOD-017`, `XMOD-PIN-BOM` (`validate_project`)
2. **External Verification (Outside AutoEDA's Scope):** Zero engine errors in AutoEDA **does not** prove physical manufacturability, EMC/EMI immunity, thermal layout performance, PCB signal integrity, or firmware timing. Always distinguish:
   - *Model validation* (AutoEDA checks pass on complete `FRESH` inputs)
   - *EDA / Simulation / Build verification* (KiCad/EasyEDA ERC & DRC, SPICE/thermal simulation, `idf.py build`, static analysis)
   - *Physical validation* (prototype bring-up, oscilloscope/logic-analyzer capture, environmental/safety testing, human sign-off).

---

## 2. Interpreting Findings, Incomplete Coverage & Snapshots

| Engine Signal | Real Meaning | Correct Agent Response |
|---|---|---|
| `status: "FRESH"` + 0 errors + full coverage | Current modeled checks in scope passed. | Reuse snapshot; do not re-run unless inputs changed. |
| `status: "STALE"` or `"MISSING"` | Snapshot is outdated or uncomputed. | Run `compute_context` or `validate_project` for that module before judging pass/fail. |
| `notEvaluableChecks` > 0 or `data_required` | Required inputs/provenance are missing; check could not run. | **Never** treat as passed or infeasible. Surface exact missing fields or `MissingDataRequest`. |
| `solver.termination: "budget_exhausted"` | Pin solver hit compute limit before exhausting search space. | **Never** claim pin assignment is impossible; inspect constraints or narrow signal scope. |
| `coreHardwareCoverageRatio` < 1 / `moduleCoverageRatio` < 1 | Partial project coverage. | Note exact coverage scope; avoid running `sync_missing_data_tasks` without full coverage (or `allowCreateOnlyOnIncomplete: true` when creating tasks only). |
| `render_document` `overview` (`not_evaluated`) | Metadata-only preview without validation execution. | Never cite as gate pass; run `validate_project` if gate evidence is needed. |

---

## 3. Diagnostic & Iteration Loop

1. **Read Existing Reports First:** Call `get_validation_report({ projectId })` (or domain `get_*`) before triggering `validate_project`.
2. **Trace Root Cause, Not Symptoms:**
   - Check `finding.code`, `severity` (`error`, `data_required`, `warning`, `info`), affected entity IDs, and `list_relations({ projectId, entityId, onlySuspect: true })`.
   - When modifying a shared entity (IC, power rail, bus, pin profile), run `analyze_impact({ kind: "cascade", projectId, entityId })` or `analyze_impact({ kind: "replacement", ... })` to see downstream blast radius before writing.
3. **Remediate in the Right Module:**
   - Voltage mismatch -> fix regulator rail in `power` or port/level-shifter in `architecture`.
   - Pin conflict -> adjust `pin_matrix` or evaluate alternate IC in `components` + `pinout`.
   - External CAD/FW artifact drift -> mark `notify_revalidation({ target: "cad_integration" | "firmware_integration" | "requirement_artifact", ... })` and import via `import_cad_diff` / `import_espidf_artifact`.
4. **Scoped Re-Validation Only:**
   - After writes (`WRITE` tools never run global validation synchronously), recompute **only** the affected module (`compute_context` or `validate_project({ projectId, module })`).
   - Run global `validate_project({ projectId })` or `module: "cross_module"` only at milestones, cross-domain edits, or gate readiness checks.

---

## 4. Anti-Loop & Anti-Thrash Rules

- **Never repeat an identical operation on unchanged inputs:** If `validate_project`, `compute_pinout`, or `mutate_project` returns the same error/status and nothing changed in D1, retrying will not help.
- **Requirements correction cycles:** Follow SKL-03 in `autoeda-requirements` (max three cycles on initial creation, two on editing) and its circuit breakers CB-1 (stagnation), CB-2 (oscillation/regression), CB-3 (human dependency), CB-4 (repeated concurrency conflict), and CB-5 (evaluation instability). Do not maintain a second, incompatible limit set here.
- **Stop micro-tweaking dead ends:** After at most 2–3 failed iterations on the same constraint, step back and:
  1. Re-read the underlying schema/engine finding and upstream entities (`get_entities`, `list_versions`).
  2. Check whether the issue is a physical/architectural incompatibility requiring a strategy pivot (e.g., different IC package, external I2C mux, level shifter, Buck instead of LDO).
  3. If blocked on missing data or a material trade-off, stop iterating and consult the engineer with the exact blocker and options.
