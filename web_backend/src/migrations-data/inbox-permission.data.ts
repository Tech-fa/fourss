export type RolePermissionRow = {
  subject: string;
  action: string;
};

export const INBOX_READ_PERMISSION: RolePermissionRow = {
  subject: 'inbox',
  action: 'read',
};

export function hasInboxRead(permissions: RolePermissionRow[]): boolean {
  return permissions.some(
    (entry) =>
      entry.subject === INBOX_READ_PERMISSION.subject &&
      entry.action === INBOX_READ_PERMISSION.action,
  );
}

export function hasManageAll(permissions: RolePermissionRow[]): boolean {
  return permissions.some(
    (entry) => entry.subject === 'all' && entry.action === 'manage',
  );
}

export function appendInboxRead(
  permissions: RolePermissionRow[],
): RolePermissionRow[] {
  if (hasManageAll(permissions) || hasInboxRead(permissions)) {
    return permissions;
  }
  return [...permissions, { ...INBOX_READ_PERMISSION }];
}

export function removeInboxRead(
  permissions: RolePermissionRow[],
): RolePermissionRow[] {
  return permissions.filter(
    (entry) =>
      !(
        entry.subject === INBOX_READ_PERMISSION.subject &&
        entry.action === INBOX_READ_PERMISSION.action
      ),
  );
}