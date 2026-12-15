# Register an action parent type (WI-2005)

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