# WI-2005 — Register an action parent type

In your module `onModuleInit`, inject `ActionParentRegistry` and call `register`:

```typescript
this.actionParentRegistry.register({
  type: 'your_register', // snake_case, unique
  permissionSubject: 'your_permission_subject',
  teamOf: async (parentId) => { /* team id or null if missing/deleted */ },
  title: async (parentId) => { /* short title or null */ },
  link: (parentId, actionId) => `/path/to/${parentId}`,
  isHighRisk: async (parentId) => false, // optional; D7 justification rule
  maxDueDate: async (parentId) => null, // optional
  assertMutable: async (parentId) => { /* throw if parent is closed */ },
});
```

Embed `web_dashboard/src/components/common/immediate-actions.vue` with `parent-type` and `parent-id`. Actions use `POST /actions` and shared verification rules.

---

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

---

# WI-2012 — Register a CSV import kind

Add a kind provider in `web_backend/src/imports/kinds/`, register in `ImportsModule.onModuleInit`:

```typescript
this.registry.register({
  kind: 'your_kind',
  labelKey: 'imports.kinds.your_kind',
  permission: { subject: 'your_subject', actions: ['create', 'update'] },
  columns: [{ name: 'col', required: true, description: '…' }],
  example: { col: 'sample' },
  async validate(rows, ctx) {
    return rows.map((row, index) => ({
      row: index + 1,
      data: row,
      errors: [],
    }));
  },
  async commit(rows, manager, user) {
    return { created: 0, updated: 0, unchanged: 0 };
  },
});
```

Add dashboard locale keys under `imports.kinds.*` and `errors.imports.*` for new error codes. Shared endpoints handle preview and commit.

---

# WI-2009 — Register an evidence record type

In your module `onModuleInit`, register with `EvidenceRecordRegistry` (global `EvidenceModule`):

```typescript
// web_backend/src/evidence/registrations/<type>.evidence-registration.ts
this.registry.register({
  type: 'your_record', // snake_case, unique
  permissionSubject: 'your_permission_subject',
  defaultClauses: ['iso-45001:9.3'], // refs for ClauseService.resolveRef; may be []
  title: async (recordId) => null,
  date: async (recordId) => null,
  teamOf: async (recordId) => null, // null if missing/deleted; file uses null + documents:read gate
  link: (recordId) => `/path/${recordId}`,
  versions: { current, get }, // optional; documents only in WI-2009
  listRecordIds: async () => [], // optional; for POST /evidence/rules/:id/apply backfill
});
```

Add the registration class to `evidence.module.ts` providers. After creating a record, call `EvidenceLinkService.applyRules(type, recordId, actorId)`. Default rules are seeded on boot from `defaultClauses` (never re-created if an admin deleted or disabled them). API: `/evidence` (`evidence_links`, `evidence_rules` permissions). Agent guide: `EVIDENCE_LINKS_GUIDE` in `web_backend/src/agent-helper/evidence-links.ts` and dashboard copy.

---

# WI-2015 — Contractor register

- Backend: `web_backend/src/contractors/`; migration `1795000000008-contractors.ts`; permission `contractors`.
- Certificate status: `certificate-status.ts` + Ontario calendar in `util/deadline.ts`.
- Evidence type `contractor` (`ContractorEvidenceRegistration`); `applyRules` on create.
- Reminder source `contractor_certificate`.
- Dashboard: `web_dashboard/src/components/contractors/` → `/operations/contractors`.

---

# WI-2016 — Register an inbox source

In your module `onModuleInit`, inject `InboxSourceRegistry` (`web_backend/src/inbox/inbox-source.registry.ts`) or call `InboxService.registerSource`:

```typescript
this.inboxSourceRegistry.register({
  type: 'your_kind', // snake_case, unique
  labelKey: 'inbox.sources.your_kind',
  kind: 'training', // action | approval | acknowledgement | review | training | other
  async itemsFor(userId, ctx) {
    // ctx: { now: number; daysSoon: number }
    return [
      {
        type: 'your_kind',
        id: 'record-id',
        title: 'Short title',
        context: 'Parent record title',
        route: '/path/to/record',
        dueDate: null,
        status: null,
        createdAt: Date.now(),
      },
    ]; // at most 200 items; InboxService sorts and sets urgency
  },
});
```

Add backend i18n under `inbox.sources.*` and dashboard keys under `inbox.*` when needed. Built-in routes and kinds: see `.cursor/skills/fourss/SKILL.md` (Inbox).
