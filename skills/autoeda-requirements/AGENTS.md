# AGENTS.md — AutoEDA Requirements

Read `SKILL.md` first (and `autoeda-mcp` for shared MCP v3 rules).

## Rules

- Inspect `get_requirements_context({ projectId, sections: ["fsd"] })` (run `compute_context` if `MISSING`/`STALE`) before asking questions.
- Persist decisions continuously via `create_proposal` (`propose`) or `mutate_project` (`edit`), never in chat only.
- Use exact enums (`verificationMethod`: `analysis|test|inspection|demonstration`; `state`: never self-approve `Aprobado`).
- Run `check_fsd_readiness` and `record_semantic_review` (`observed`/`pending`), and preview via `render_document` (`kind: "fsd"`).
