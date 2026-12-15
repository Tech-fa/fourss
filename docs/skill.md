# WI-2006 signatures skill

## Append-only rows

- Table `signatures` has no `updated_at` or `deleted`.
- `SignatureService.sign()` inserts only; there is no update or delete API.
- `SignatureImmutabilitySubscriber` blocks TypeORM update/remove/softRemove.

## Server-side signing

```ts
await signatureService.sign({
  recordType: 'document_version',
  recordId: String(documentVersionId),
  recordVersion: String(versionNumber),
  meaning: SignatureMeaning.APPROVED,
  signerId: user.id,
  method: SignatureMethod.CLICK,
}, manager);
```

Idempotent on `(record_type, record_id, record_version, signer_id, meaning)`.

## Register a record type

```ts
signatureService.registerRecordType({
  type: 'training_session',
  permissionSubject: 'trainings',
  teamOf: async (recordId) => /* team id or null */,
  currentVersion: async (recordId) => ({ version: '1', content?: {...} }),
  meanings: [SignatureMeaning.ATTENDED],
  allowDirect: true,
});
```

`GET /signatures` needs `signatures:read` plus read on the subject for the record team.
`POST /signatures` needs `signatures:create`, `allowDirect: true`, and an allowed meaning.

## Dashboard

- `SignaturePad.vue` emits typed or drawn payloads for POST `/signatures`.
- `SignatureList.vue` calls GET `/signatures?recordType=&recordId=`.