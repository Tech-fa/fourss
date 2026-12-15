# WI-2003 — Standards clause model

## Import format (D6)

JSON file (max 5 MB): `standard`, `version`, `clauses[]` with optional `documented_information` and `scoring`. Upsert by version key + clause number. `licensed_text` is never set by import.

## Public vs private clause fields

- Use `ClauseService.toPublicClause()` for shares, exports, trees, and lists — strips `licensedText`.
- `GET /standards/clauses/:id` returns licensed text for authorized readers.

## Applicability

- No `clause_applicability` row means applicable.
- Not applicable requires justification (≥ 10 characters).
- Implementation progress counts only documents on applicable clauses (custom documents always count).