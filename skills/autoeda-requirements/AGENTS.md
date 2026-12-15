# AGENTS.md — AutoEDA Requirements

`SKILL.md` is the operative procedure (and `autoeda-mcp` for shared MCP v3 rules). This guide only points to it; it does not duplicate SKL-01..SKL-08.

## Rules

- Inspect `get_requirements_context({ projectId, sections: ["fsd"] })` to read content, and the `readiness` section for eligibility (its envelope `status` — `FRESH` | `STALE` | `MISSING` — is authoritative). A targeted READ is enough when the question only needs reading; do not evaluate merely to ask. Materialize only when a needed snapshot is `STALE`/`MISSING` (SKL-02).
- Persist decisions continuously via `create_proposal` (`propose`) or `mutate_project` (`edit`), never in chat only. Group coherent writes; never self-approve `Aprobado` (SKL-06, SKL-07).
- Use exact enums (`verificationMethod`: `analysis|test|inspection|demonstration`). After a coherent write block, finish with check-on-finish and bounded correction (SKL-02, SKL-03); hand off with SKL-08.
- `record_semantic_review` is for genuine observations (`observed`/`pending`), not a ritual after every routine edit. `render_document` (`kind: "fsd"`) is for when a document is actually needed, not after every task.
