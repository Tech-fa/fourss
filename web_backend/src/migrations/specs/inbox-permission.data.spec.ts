import { defaultRoles } from '../../permissions/permissions';
import {
  appendInboxRead,
  hasInboxRead,
  removeInboxRead,
} from '../../migrations-data/inbox-permission.data';

describe('inbox permission migration data (AC-4)', () => {
  it('appends inbox:read once and removes it on down', () => {
    const base = [{ subject: 'teams', action: 'read' }];
    const up = appendInboxRead(base);
    expect(hasInboxRead(up)).toBe(true);
    expect(appendInboxRead(up)).toEqual(up);
    expect(removeInboxRead(up)).toEqual(base);
  });

  it('leaves manage-all roles unchanged', () => {
    const admin = [{ subject: 'all', action: 'manage' }];
    expect(appendInboxRead(admin)).toEqual(admin);
    expect(hasInboxRead(appendInboxRead(admin))).toBe(false);
  });

  it('grants inbox:read for every default Observer permission subject via migration helper', () => {
    const observer = defaultRoles.find((role) => role.name === 'Observer');
    expect(observer).toBeDefined();
    const migrated = appendInboxRead(observer!.permissions as { subject: string; action: string }[]);
    expect(hasInboxRead(migrated)).toBe(true);
  });
});