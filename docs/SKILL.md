# WI-2003 — Standards clause model

## Import format (D6)

JSON file (max 5 MB): `standard`, `version`, `clauses[]` with optional `documented_information`, `scoring`, and `licensed_text` (COR questions only). Upsert by version key + clause number.

## Built-in seeds (WI-2004)

- `web_backend/src/standards/seed/iso-45001-2018.tree.json` — 56 ISO 45001:2018 + Amd 1:2024 clauses with paraphrased guidance and the 17 legacy documented-information keys.
- `web_backend/src/standards/seed/cor-2020.tree.json` — COR 2020 element skeleton (554 points, no questions).
- Migration `1795000000002-seed-iso-45001-cor-2020.ts` loads both via `ClauseTreeImporter`.

## COR question import

- Template: `GET /standards/cor-2020/questions/template` (`standards:read`).
- Import: `POST /standards/cor-2020/questions/import` multipart file (`standard_library:create`).
- Parses CSV/XLSX (max 2 MB, 1000 rows). Validates rows and element totals (rollup for elements 1, 8, 14 from sub-elements). Grand total 554.
- Question wording → `clauses.licensed_text`; short title from file. Logic in `cor-question-import.ts`.

## Public vs private clause fields

- Use `ClauseService.toPublicClause()` for shares, exports, trees, and lists — strips `licensedText`.
- `GET /standards/clauses/:id` returns licensed text for authorized readers.

## Applicability

- No `clause_applicability` row means applicable.
- Not applicable requires justification (≥ 10 characters).
- Implementation progress counts only documents on applicable clauses (custom documents always count).