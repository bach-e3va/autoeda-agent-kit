# Engineering Lifecycle & Specialist Skill Coordination

> Load this reference when structuring multi-domain electronics work, routing across AutoEDA modules, or deciding how downstream findings feed back upstream.

## 1. Pragmatic Systems Engineering Basis

`autoeda-workflow` adapts practical principles from **ISO/IEC/IEEE 15288** (technical lifecycle processes and configuration/baseline discipline), **ISO/IEC/IEEE 29148** (iterative requirements refinement, derived requirements, and bidirectional traceability), **NASA Systems Engineering Handbook (NASA/SP-2016-6105 Rev 2)** (V-model symmetry between design decomposition and verification/validation, plus the four standard verification methods: `analysis`, `test`, `inspection`, `demonstration`), and **iterative hardware–firmware co-design**.

- These references provide **practical engineering heuristics only**—never formal standard compliance claims, and never heavyweight bureaucracy for routine tasks.
- **Verification vs. Validation (NASA SE distinction):**
  - *Verification* checks whether the design/artifact meets its technical requirements (`REQ-*`, `ARC-*`, `PWR-*`, `PIN-*`, `CAD-*`, `FW-*`).
  - *Validation* confirms the realized product satisfies stakeholder needs in its real operating environment (bench bring-up, HIL, thermal/EMC, field testing—outside AutoEDA's static model).

---

## 2. Responsibility Layering

```text
Electronics Engineer (Final Authority on Scope, Approvals, Physical Reality)
        │
        ▼
autoeda-workflow (Intent triage, dependency planning, continuity, cross-skill routing)
        │
        ▼
Specialized Skills (Domain knowledge: requirements, architecture, power, components, pinout, cad, firmware, review)
        │
        ▼
AutoEDA MCP v3 Interface (46 READ / WRITE / COMPUTE tools, OAuth 2.1, toolsets)
        │
        ▼
AutoEDA Deterministic Engine + D1 (Zod schemas, @autoeda/engineering rules, snapshots, audit log)
```

---

## 3. Domain Dependency Matrix & Skill Routing

These 13 engineering domains represent **concurrent work areas connected by dependencies**, not a mandatory linear waterfall:

| Engineering Domain | Specialist Skill | Needed Inputs | Expected Outputs in AutoEDA | Typical Downstream Consumers |
|---|---|---|---|---|
| **1. Project Definition** | `autoeda-requirements` | User problem, operating environment, constraints | `system_definition` (scope, modes, external interfaces, `assumptions`, `openQuestions`) | Requirements, Architecture, Power |
| **2. Requirements** | `autoeda-requirements` | `system_definition`, stakeholder needs | Atomic `requirement` entities (`REQ-*`), `specs[]`, `verificationMethod`, typed relations | Architecture, Power, Components, FW, FSD |
| **3. Architecture** | `autoeda-architecture` | `REQ-*`, system modes, voltage domains | `architecture` (`block`, `connection`, `bus`, `interfaceContract` v2) + `"allocates"`/`"implements"` | Power, Components, Pinout, CAD, FW |
| **4. Component Selection** | `autoeda-components` | Electrical/thermal specs, `MFG-REQ-*`, `SEL-REQ-*`, `blockId` | `component` (`ratings`, `provenance`, `lifecycleStatus`, `package`, AML `group`) | Power, Pinout, BOM, CAD |
| **5. Power** | `autoeda-power` | Sources, rails, modes, regulator ratings, load profiles | `power_source`, `power_rail`, `power_load`, `power_mode`, `power_verification` | Architecture, Components, Pinout, Thermal/FSD |
| **6. Electrical Interfaces** | `autoeda-architecture` + `autoeda-pin-assignment` | `interfaceContract` v2, rail modes, pin profiles, termination | Verified I2C/SPI/UART/I2S/CAN/RS-485 margins & `IC-*` evaluations | Pinout, CAD constraints, Firmware HW-FW v2 |
| **7. Pinout** | `autoeda-pin-assignment` | Active `component_instance`, `signal`, `pin_profile`, `system_definition.constraints` | Validated `pin_matrix` (`PIN-001..PIN-026`), human-approved pin revision | CAD netlist/sync, Firmware HW-FW v2 |
| **8. BOM** | `autoeda-components` | Selected parts, `dnp`, `group` alternates, `get_supplier_snapshot` | Live `get_bom` / `compute_context({ module: "bom" })` (`BOM-*`, MOQ, feeder fees) | Cost/procurement decisions, Design Package |
| **9. CAD** | `autoeda-cad` | Approved/draft Pinout, BOM, architecture, PCB spec | `cad_schematic_sheet`, `cad_symbol_instance`, `cad_net`, `cad_pcb_spec`, external ERC/DRC | Physical KiCad/EasyEDA PCB, XMOD checks |
| **10. Firmware** | `autoeda-firmware` | Approved Pinout revision, Power rails/modes, FW `REQ-*` | `fw_component`, `fw_interface`, `fw_task`, `fw_state_machine`, `fw_test_case`, HW-FW v2 | ESP-IDF / target firmware repo, HIL runs |
| **11. Validation** | `autoeda-review` (or domain skill) | Modified entities, `FRESH` snapshots | `validate_project`, `get_validation_report`, `analyze_impact`, `sync_missing_data_tasks` | Remediation tasks, Gate readiness |
| **12. Documentation** | `autoeda-requirements` / `autoeda-review` | `FRESH` FSD / design snapshots, baselines | `render_document` (`kind: "fsd"` or `"design_package"`) | Stakeholder review, Baseline freeze |
| **13. Review & Iteration** | `autoeda-review` | Proposals, `get_validation_report`, `list_relations({ onlySuspect: true })` | Classified findings (Blocker/Warning/Observation), `add_comment`, `record_semantic_review` | Human approvals, Targeted rework |

---

## 4. Non-Linear Development & Backward Iteration Triggers

- **Parallel progress:** Once core requirements and blocks exist, Component Research, Power Budget, and initial Architecture ICD refinement can advance concurrently as long as shared IDs (`blockId`, `railId`, `componentId`) remain explicit.
- **Common backward loops (resolve locally without restarting the project):**
  1. **Pinout -> Component / Architecture:** `compute_pinout` exposes resource contention or `PIN-015` constraint conflict -> evaluate IC replacement with `analyze_impact({ kind: "replacement", ... })` or adjust bus sharing in `autoeda-architecture`.
  2. **Power -> Components / Architecture:** `get_power_budget` reveals LDO thermal dissipation (`regulator_tj_c`) or `Vin_min` brownout -> switch regulator topology (LDO -> Buck), swap component, or update mode availability.
  3. **CAD / ERC -> Pinout / Components:** `preview_cad_diff` / `import_cad_validation_report` reveals missing pull-up/decoupling or swapped net -> import diff via `import_cad_diff` (human proposal) or fix upstream Pinout/Component without silently overwriting Pinout.
  4. **Firmware -> Pinout / Architecture:** Driver timing, DMA, or reset-recovery (`fw_task` / `interfaceContract` v2) requires dedicated CS/IRQ/reset pin -> update signal/interface and re-evaluate affected Pinout revision.
  5. **Supplier / BOM -> Component / Requirements:** `refresh_supplier_parts` shows `nrnd`/`eol` or `Extended` feeder cost violating `MFG-REQ-*` -> select AML alternate via `analyze_impact` or ask engineer to relax cost/batch constraint.

---

## 5. Coordination Protocol Without Duplicating Domain Knowledge

1. Load **only** the `SKILL.md` (and specific `references/` file) for the active domain—never dump all specialist skills at startup.
2. Before handing off to another domain, verify the upstream contract it depends on is persisted (or explicitly marked as an assumption/open question).
3. Respect `autoeda-mcp` toolset scope: stay on `?toolset=full` during cross-domain orchestration; recommend focused `?toolset=<profile>` when the session stays inside one domain.
