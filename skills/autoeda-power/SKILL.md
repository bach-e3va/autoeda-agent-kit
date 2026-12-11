---
name: autoeda-power
description: >-
  Model, analyze, and audit power trees, sources, regulators, load profiles,
  efficiency/thermal dissipation, power sequencing, and deterministic PWR-001..PWR-023
  checks in AutoEDA via MCP.
license: MIT
compatibility: Compatible with any MCP client supporting Streamable HTTP + OAuth 2.1.
metadata:
  author: AutoEDA
  version: "1.2.0"
---

# AutoEDA Power Budget & Rails

Model power sources, conversion stages, operating modes, and worst-case current/thermal margins using AutoEDA's deterministic engine (`get_power_budget`).

## 1. Mandatory Startup Sequence

1. Call `list_projects` and `agent_permissions` first.
2. Inspect current sources, rails, loads, modes, and active `PWR-001..PWR-023` warnings using `get_power_budget`.
3. Cross-check input voltage range, battery autonomy, and thermal requirements via `list_entities` (`requirement`), architecture connections via `get_architecture_overview`, and regulator/inductor/TVS BOM margins via `get_bom` / `autoeda-components`.

## 2. Core Workflow

1. **Sources First:** Define every primary source (USB-C/PD, DC 24 V bus, Li-Ion pack, PoE, solar) with realistic min/nom/max voltages, current limit, and energy capacity where applicable.
2. **Conversion Topology & Efficiency:** Model switching converters (Buck, Boost, Buck-Boost, Flyback/Isolated DC-DC) and LDOs with conservative efficiency curves at operating load—not best-case peak datasheet numbers (see [Power Budget Methodology](references/power-budget-methodology.md)).
3. **Loads & Operating Modes:** Capture continuous, peak/burst, and deep-sleep currents per subsystem across defined project modes (`sleep`, `nominal`, `peak`).
4. **Margins & Thermal Check:** Verify converter headroom, startup inrush, brownout at `Vin_min`, and LDO/FET thermal dissipation at `Tamb_max`.
5. **Re-run Deterministic Engine:** After proposing changes (`create_proposal`) or applying authorized edits (`create_entity`/`patch_entity`), call `get_power_budget` to verify all `PWR-*` rules.

## 3. Domain Context & Governance

- Consult domain packs in `autoeda-requirements/references/domains/` (`battery-portable.md`, `usb-pd-power-delivery.md`, `automotive-12v-24v.md`, `industrial-24v-plc.md`) for surge, load-dump, and protection criteria.
- Mark unverified efficiency or current estimates explicitly as assumptions; never fabricate datasheet limits.
- Always propose via `create_proposal` when on `propose` access, never approve proposals, and use `suggest_task` for lab power-profiling follow-ups.

## MCP 2 response and engineering contract

MCP power output rounds derived numeric presentation to 12 significant digits, preserving nano/micro values. Comparison thresholds and evidence values remain exact; do not treat display rounding as a change to the electrical model. Use module:power validation to evaluate power dependencies without executing unrelated module engines. Metadata-only document overviews do not represent completed power validation.
