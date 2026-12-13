---
name: autoeda-power
description: >-
  Model, analyze, and audit power trees, sources, regulators, load profiles,
  efficiency/thermal dissipation, power sequencing, and deterministic PWR-001..PWR-024
  checks in AutoEDA via MCP.
license: MIT
compatibility: AutoEDA MCP >= 3.0.0 (Streamable HTTP + OAuth 2.1).
metadata:
  author: AutoEDA
  version: "3.0.0"
---

# AutoEDA Power Budget & Rails

Model power sources, conversion stages, operating modes, and worst-case current/thermal margins using `toolset=power` and the shared rules in `autoeda-mcp`.

## 1. Context Loading

1. Read `get_power_budget({ projectId })` (run `compute_context({ projectId, module: "power" })` if `MISSING` or `STALE`).
2. Cross-check voltage/autonomy/thermal requirements (`get_entities({ projectId, type: "requirement" })`), architecture interfaces (`get_architecture_overview`), and regulator/inductor/TVS margins (`get_bom`).

## 2. Core Workflow

1. **Sources First:** Define every primary source (USB-C/PD, DC 24 V bus, Li-Ion pack, PoE, solar) with realistic min/nom/max voltages, current limit, and energy capacity.
2. **Conversion Topology & Efficiency:** Model switching converters (Buck, Boost, Buck-Boost, Flyback/Isolated DC-DC) and LDOs with conservative efficiency curves at actual operating load—not best-case peak datasheet numbers (see [Power Budget Methodology](references/power-budget-methodology.md)).
3. **Loads & Operating Modes:** Capture continuous, peak/burst, and deep-sleep currents per subsystem across project modes (`sleep`, `nominal`, `peak`).
4. **Margins & Thermal Check:** Verify converter headroom, startup inrush, brownout at `Vin_min`, and LDO/FET thermal dissipation at `Tamb_max`.
5. **Persist & Recompute:** Persist changes coherently via `create_proposal` (`propose`), `mutate_project` (`edit`), or `submit_technical_evidence` (`targetKind: "power"`, verifiable provenance). Then run `compute_context({ projectId, module: "power" })` and `validate_project({ projectId, module: "power" })` to verify `PWR-001..PWR-024`.

## 3. Domain Rules & Precision

- Consult `autoeda-requirements/references/domains/` (`battery-portable.md`, `usb-pd-power-delivery.md`, `automotive-12v-24v.md`, `industrial-24v-plc.md`) for surge, load-dump, and protection criteria.
- Mark unverified efficiency or current estimates explicitly as assumptions; never fabricate datasheet limits.
- Power outputs round derived display values to 12 significant digits while preserving nano/micro values; underlying comparison thresholds remain exact.
