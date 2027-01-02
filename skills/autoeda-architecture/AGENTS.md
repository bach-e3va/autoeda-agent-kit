# AGENTS.md — AutoEDA Architecture

Read `SKILL.md` first (and `autoeda-mcp` for current MCP rules and compatibility requirements).

## Rules

- Agents may propose `trade_study` drafts and evaluations only. Never select an alternative, supply decision fields or reopen a human decision.

- Start with lightweight `get_architecture_overview({ projectId, includeIcd: false, includeFindings: false })`; run `compute_context({ projectId, module: "architecture" })` only if `MISSING`/`STALE` (never `force: true` on `FRESH`). Use `includeInterfaceContracts: true` (in `summary`) to audit bus contracts without downloading `detail: "full"`, and `findingsLimit`/`findingsOffset` to bound ERC output.
- Partition hardware blocks using IEC 81346-1/-2 & IEC 61082-1 (`references/block-partitioning-iec81346.md`) mapped to official `data.category` presets and `data.blockType` (`functional` | `physical` | `external`); never model software layers (`L0/L1/L2`) or passive micro-blocks.
- Model links as functional channels (`connection` for 1:1 links with `railId`/`fromPortId`/`toPortId`) and shared multipoint `bus` entities (never individual pin wires; use `signalCount` and official presets + `protocolId` per `references/buses-and-icd.md`).
- Create blocks, ports, connections/buses, and `REQ-*`/`PWR-*` relations in one atomic batch (`create_proposal` or `mutate_project` with `tempId`/`$tempId`); use `interfaceContract` (`contractVersion: 2`) on typed buses.
- After edits, verify `ARC-001..ARC-026` with a single `compute_context({ projectId, module: "architecture", includeIcd: false, includeLayout: false, findingsLimit: 50 })`; do not double-compute with `validate_project({ module: "architecture" })`. Reserve `validate_project({ module: "cross_module" })` for milestone cross-module checks.
