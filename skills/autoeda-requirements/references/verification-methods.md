# Verification Methods & Lifecycle Separation

## 1. Never Confuse Approval with Verification

- **Specification approval (`state: "Aprobado"`):** Human stakeholders agreed the requirement belongs in the baseline. Allowed lifecycle states: `Borrador -> Pendiente -> En revisión -> Aprobado | Rechazado -> Obsoleto` (agents can propose/draft, never approve).
- **Implementation (`implementationStatus`):** `not_started` -> `in_progress` -> `implemented` (design/architecture/CAD/firmware work completed).
- **Technical Verification (`verification` + formal records via `get_requirements_context` `sections: ["verifications"]`):**
  - `status`: `unverified` -> `planned` -> `in_progress` -> `passed` | `failed` | `waived`
  - `plan` / `procedure`, `criteriaLimit`, `measuredValue` / `result`, and traceable `evidence` (or `waiverJustification` if `waived`).
  - Only human engineers can mark verification `passed` or `waived`.
- **Stakeholder Validation (`get_requirements_context` `sections: ["validations"]`):** Decoupled confirmation by stakeholders that the specification satisfies intended operational use.

## 2. Four Standard Verification Methods (`verificationMethod`)

| Value | Meaning | Typical Electronics Example |
|---|---|---|
| `analysis` | Mathematical calculation, simulation, or WCCA | Battery life budget (`get_power_budget`), thermal `Tj` margin calculation |
| `test` | Instrumented measurement under controlled conditions | Ripple < 30 mVpp at 2 A load on oscilloscope; sleep current with SMU |
| `inspection` | Visual, CAD, BOM, or documentation examination | Creepage/clearance >= 3 mm on PCB layout; UL94 V-0 flammability certificate |
| `demonstration` | Functional operation in realistic scenarios without specialized instrumentation | Device pairs via BLE within 10 s and reports packet |

## 3. Integration with AutoEDA Power

For electrical/battery requirements with `spec` (`duration`, `current`, `power`, `voltage`, `temperature`), AutoEDA's Power module links `power_verification` entities (`validates` relation) to compute pass/fail margins live without duplicating numeric limits.
