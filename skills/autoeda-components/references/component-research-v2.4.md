# Comparative Electronic Component Research & Commercial Gate (Plantilla v2.4 Adapted for AutoEDA)

> Hard-gate protocol for evaluating, comparing, and selecting electronic components in AutoEDA with zero fabricated commercial data and strict project-scoped traceability.

## 1. Core Non-Negotiable Rules (Hard Gates)

1. **Criteria Before MPN Recommendations:** Never recommend an MPN until verifying requirements from the active AutoEDA project (`get_entities` for `requirement` & `component` with `compact: true`; plus `get_power_budget` and `get_architecture_overview({ includeIcd: false, includeFindings: false })` only if not already loaded in the session) plus user clarifications for missing mandatory limits (**Gate 1**). Maintain strict `projectId` isolation—never import specs from unrelated projects.
2. **Access Declaration (Section 7.0):** Before stating stock, pricing, MOQ, C-code (`Cxxxxx`), or SMT library tier (`Basic`/`Preferred`/`Extended`), declare `accessStatus` (`LIVE` | `PARTIAL` | `NONE`), `mechanism` (`JLCPCB_API` / `JLCPCB+LCSC_DETAIL` / `LCSC_DETAIL` / `JLCSEARCH_MIRROR`), and `checkedAt`.
3. **No Commercial Fact Without `queryId`:** Every stock/price/SMT figure must reference a live `queryId` from `refresh_supplier_parts` for the matching item. `observationKey` identifies request parameters and can recur. Check the channel, mechanism, `checkedAt`, expiry and cache status before describing freshness. Reconcile C-code, MPN, manufacturer and package against the target. If sources disagree or identity remains unresolved, stop at technical preselection. Treat `MODEL_KNOWLEDGE` and historical `get_bom` / `get_supplier_snapshot` records solely as `historical_observations`, never as live stock proof.
4. **Missing != Zero Stock:** `stock: null` or absent SKU metadata means `LISTED_STOCK_UNKNOWN`, never `LISTED_NO_STOCK` (`0`).
5. **Channel Integrity (Rule 7 — Authorized JLCPCB Channel):** When targeting JLCPCB PCBA (`channel: "jlcpcb"`), rely strictly on verified JLCPCB responses for stock, price breaks, and `libraryType` (`jlcpcbVerified: true`). Never pass external LCSC/mirror/DigiKey/Mouser figures off as JLCPCB SMT availability (check `accessStatus` on the individual part even when the overall search is `LIVE`).

## 2. Sequential Evaluation Flow (Gates 0–2 & Stages A–G)

### Phase 1 — Brief & Requirement Traceability (Gates 0 & 1)
1. Emit Access Declaration (`access_status`, `mechanism`, `checked_at`).
2. Extract confirmed parameters from AutoEDA (`projectId`) and the active conversation; mark absent required bounds as `NO DEFINIDO`.
3. Classify criteria using local codes **`SEL-REQ-001`, `SEL-REQ-002`...** linked to existing AutoEDA `REQ-*` entity IDs (`MANDATORY`, `PREFERRED`, `OPTIONAL`, `PROHIBITED`, `UNKNOWN / NOT_DEFINED`) so they never collide with project `REQ-*` IDs.
4. Emit unavoidable physical/interface side-requirements cleanly as **`DERIVED_PROPOSAL`** (e.g., required boot resistors, bulk caps, gate drivers, level shifters) via `create_proposal`.
5. **Gate 1 Block:** If mandatory bounds (voltage rail min/max, peak/steady current, bus speed, thermal range, allowed manufacturers, target batch `MFG-REQ-*`) remain undefined, stop and ask the user before proposing candidates.

### Phase 2 — Broad Discovery (Long List)
- Search all eligible families by family prefix (`refresh_supplier_parts` with `kind: "search"`, `limit: 5`, `compact: true`, `bypassCache: false` first, then `kind: "lookup"` on shortlisted codes) and record coverage (`COMPLETE`, `PARTIAL`, `UNKNOWN`) in the search log -> tag initial finds `DISCOVERED`.

### Phase 3 — Technical Screening & Integration (Short List, Stages A–D)
1. **Stage A (Functional Match):** Shortlist (`SHORTLISTED`) candidates meeting core electrical function.
2. **Datasheet Audit (ROC vs AMR):** Check official manufacturer datasheets strictly against **Recommended Operating Conditions (ROC)** (`limitBasis: "guaranteed"` when datasheet-backed; never treat **Absolute Maximum Ratings** as normal operating margins). Leave unverified specs null rather than guessing.
3. **Stage B (`MANDATORY` / `PROHIBITED` Filter):** Any mandatory fail -> `REJECTED` with exact rule/reason; missing datasheet data -> `PENDING_VERIFICATION`.
4. **Stages C & D (Integration & Lifecycle):** Verify mandatory external passives/protections, power/thermal equations (`Tj`, dropout, `Isat`, `COMP-RATINGS`, `COMP-PROVENANCE`, `COMP-PKG-MISMATCH`), pinout readiness (`analyze_impact` with `kind: "replacement"`), and lifecycle (`active`, avoiding `nrnd`/`eol`/`obsolete`) -> candidates passing A–D reach **`TECHNICAL_PRESELECTION`**.

### Phase 4 — Exact Commercial Check & BOM Scenarios (Gate 2, Stages E–G)
1. **Stage E (Exact Availability):** Run `refresh_supplier_parts` (`kind: "lookup"` / `"search"`) on shortlisted MPNs/LCSC codes, verifying exact MPN + `package` match, stock `>= batch_qty`, MOQ, and SMT tier (`Basic` / `Preferred` vs `Extended`).
   - If `access_status !== "LIVE"`, **stop cleanly at `TECHNICAL_PRESELECTION` and state `NO HAY CANDIDATO ELEGIBLE CONFIRMADO`** without forcing commercial promotion.
2. **Stages F & G (Total Solution Cost & Decision):** Compute solution cost (IC + required support passives) for the project's **single target batch size (`MFG-REQ-*`) and target PCBA mode** (`economic` vs `standard`) via `get_bom` / `compute_context({ module: "bom", boards, mode })`. If `MFG-REQ-*` is undefined, run only **one** representative prototype lot (e.g., `boards: 5`); do **not** run all 10 combinations (`2/5/10/20/50` × `economic`/`standard`) unless the user explicitly asks for volume-break sensitivity.

## 3. Output Modes (Formal Comparative vs Compact Mode)

- **Full 11-Section Output (ONLY for formal multi-candidate selections of critical ICs, Regulators, Transceivers, Sensors, Connectors):**
  1. Access Declaration (7.0) & Executive Result (12.1)
  2. Assignment Brief (1.1) & `SEL-REQ-*` Matrix (12.2)
  3. Search Scope & `queryId` Log (12.3)
  4. Long List & Short List (12.4)
  5. Comparative Technical Matrix (12.5, ROC values, units, conditions, datasheet ref)
  6. System Integration, Block Links & Equations (12.6, incl. `DERIVED_PROPOSAL`)
  7. Commercial & Manufacturing Table (12.7, each row tied to `queryId`)
  8. BOM Scenario Cost (12.8: target `MFG-REQ-*` lot & PCBA mode; extra volume tiers only if requested)
  9. Formal Rejection Log (12.9: failed stage + evidence)
  10. Recommendation (12.10) & Open Decisions (12.11)
  11. **AutoEDA MCP Payload (Section 13):** Mapped cleanly to `submit_technical_evidence` / `mutate_project` / `create_proposal` (`ratings.*`, `limitBasis`, `provenance.*`, `lifecycleStatus`, `supplier.libraryType`, `kind: "group"`).
- **Compact Mode (Passives `R`/`C`/`L`/generic diodes/ESD, single-part refreshes, or incremental evidence updates):** Summarize Access Declaration, `queryId`, `libraryType` (`Basic` preferred), derating margins, `ratings`/`provenance`, and target MCP delta concisely without emitting all 11 sections.
