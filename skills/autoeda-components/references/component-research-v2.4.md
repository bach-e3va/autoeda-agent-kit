# Comparative Electronic Component Research & Commercial Gate (Plantilla v2.4 Adapted for AutoEDA)

> Hard-gate protocol for evaluating, comparing, and selecting electronic components in AutoEDA with zero fabricated commercial data and strict project-scoped traceability.

## 1. Core Non-Negotiable Rules (Hard Gates)

1. **Criteria Before MPN Recommendations:** Never recommend an MPN until verifying requirements from the active AutoEDA project (`get_project`, `list_entities` for `requirement` & `component`, `get_power_budget`, `get_architecture_overview`) plus user clarifications for missing mandatory limits (**Gate 1**). Maintain strict `projectId` isolation—never import specs from unrelated projects.
2. **Access Declaration (Section 7.0):** Before stating stock, pricing, MOQ, C-code (`Cxxxxx`), or SMT library tier (`Basic`/`Preferred`/`Extended`), declare `access_status` (`LIVE` | `PARTIAL` | `NONE`), `mechanism` (`JLCPCB_API` / `JLCPCB+LCSC_DETAIL` / `LCSC_DETAIL` / `JLCSEARCH_MIRROR`), and `checked_at`.
3. **No Commercial Fact Without `query_id`:** Every stock/price/SMT figure must reference a live `queryId` from `search_supplier_parts` or `get_supplier_part` (logged in the "search_runs" ledger (`queryId`)). Treat `MODEL_KNOWLEDGE` and historical `get_bom` snapshots solely as `historical_observations`, never as live stock proof.
4. **Missing != Zero Stock:** `stock: null` or absent SKU metadata means `LISTED_STOCK_UNKNOWN`, never `LISTED_NO_STOCK` (`0`).
5. **Channel Integrity (Rule 7 — Authorized JLCPCB Channel):** When targeting JLCPCB PCBA (`channel: "jlcpcb"`), rely strictly on verified JLCPCB responses for stock, price breaks, and `libraryType` (`jlcpcbVerified: true`). Never pass external LCSC/mirror/DigiKey/Mouser figures off as JLCPCB SMT availability (`access_status` degrades to `PARTIAL` or `NONE`).

## 2. Sequential Evaluation Flow (Gates 0–2 & Stages A–G)

### Phase 1 — Brief & Requirement Traceability (Gates 0 & 1)
1. Emit Access Declaration (`access_status`, `mechanism`, `checked_at`).
2. Extract confirmed parameters from AutoEDA (`projectId`) and the active conversation; mark absent required bounds as `NO DEFINIDO`.
3. Classify criteria using local codes **`SEL-REQ-001`, `SEL-REQ-002`...** linked to existing AutoEDA `REQ-*` entity IDs (`MANDATORY`, `PREFERRED`, `OPTIONAL`, `PROHIBITED`, `UNKNOWN / NOT_DEFINED`) so they never collide with project `REQ-*` IDs.
4. Emit unavoidable physical/interface side-requirements cleanly as **`DERIVED_PROPOSAL`** (e.g., required boot resistors, bulk caps, gate drivers, level shifters) via `create_proposal`.
5. **Gate 1 Block:** If mandatory bounds (voltage rail min/max, peak/steady current, bus speed, thermal range, allowed manufacturers, target batch `MFG-REQ-*`) remain undefined, stop and ask the user before proposing candidates.

### Phase 2 — Broad Discovery (Long List)
- Search all eligible families by family prefix (`search_supplier_parts` with prefix first, then exact variants) and record coverage (`COMPLETE`, `PARTIAL`, `UNKNOWN`) in the search log -> tag initial finds `DISCOVERED`.

### Phase 3 — Technical Screening & Integration (Short List, Stages A–D)
1. **Stage A (Functional Match):** Shortlist (`SHORTLISTED`) candidates meeting core electrical function.
2. **Datasheet Audit (ROC vs AMR):** Check official manufacturer datasheets strictly against **Recommended Operating Conditions (ROC)** (`limitBasis: "guaranteed"` when datasheet-backed; never treat **Absolute Maximum Ratings** as normal operating margins). Leave unverified specs null rather than guessing.
3. **Stage B (`MANDATORY` / `PROHIBITED` Filter):** Any mandatory fail -> `REJECTED` with exact rule/reason; missing datasheet data -> `PENDING_VERIFICATION`.
4. **Stages C & D (Integration & Lifecycle):** Verify mandatory external passives/protections, power/thermal equations (`Tj`, dropout, `Isat`, `COMP-RATINGS`, `COMP-PROVENANCE`, `COMP-PKG-MISMATCH`), pinout readiness (`preview_component_replacement_impact`), and lifecycle (`active`, avoiding `nrnd`/`eol`/`obsolete`) -> candidates passing A–D reach **`TECHNICAL_PRESELECTION`**.

### Phase 4 — Exact Commercial Check & BOM Scenarios (Gate 2, Stages E–G)
1. **Stage E (Exact Availability):** Run `get_supplier_part` (`search_supplier_parts`) on shortlisted MPNs/LCSC codes, verifying exact MPN + `package` match, stock `>= batch_qty`, MOQ, and SMT tier (`Basic` / `Preferred` vs `Extended`).
   - If `access_status !== "LIVE"`, **stop cleanly at `TECHNICAL_PRESELECTION` and state `NO HAY CANDIDATO ELEGIBLE CONFIRMADO`** without forcing commercial promotion.
2. **Stages F & G (Total Solution Cost & Decision):** Compute solution cost (IC + required support passives) for the project's target batch size (`MFG-REQ-*`) first, or AutoEDA's standard scenarios (**2, 5, 10, 20, and 50 boards**) via `get_bom` (`economic` vs `standard`).

## 3. Structured 11-Section Report (Critical Parts) & Compact Passive Mode

- **Full 11-Section Output (ICs, Regulators, Transceivers, Sensors, Connectors):**
  1. Access Declaration (7.0) & Executive Result (12.1)
  2. Assignment Brief (1.1) & `SEL-REQ-*` Matrix (12.2)
  3. Search Scope & `queryId` Log (12.3)
  4. Long List & Short List (12.4)
  5. Comparative Technical Matrix (12.5, ROC values, units, conditions, datasheet ref)
  6. System Integration, Block Links & Equations (12.6, incl. `DERIVED_PROPOSAL`)
  7. Commercial & Manufacturing Table (12.7, each row tied to `queryId`)
  8. BOM Scenario Costs (12.8: `MFG-REQ-*` / `2, 5, 10, 20, 50`, `economic` vs `standard`)
  9. Formal Rejection Log (12.9: failed stage + evidence)
  10. Recommendation (12.10) & Open Decisions (12.11)
  11. **AutoEDA MCP Payload (Section 13):** Mapped cleanly to `submit_technical_evidence` / `batch_update_components` / `create_proposal` (`ratings.*`, `limitBasis`, `provenance.*`, `lifecycleStatus`, `supplier.libraryType`).
- **Compact Passive Mode (`R`, `C`, `L`, generic diodes/ESD):** Group standard passives cleanly by shared value, dielectric/tolerance, rated voltage, footprint (`0402`/`0603`), `queryId`, `libraryType` (`Basic` preferred), `ratings`, and `provenance` without repeating all 11 verbose sections per resistor/capacitor.
