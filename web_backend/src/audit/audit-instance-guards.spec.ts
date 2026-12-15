import { resolveAuditeeScope } from './audit-instance-guards';

describe('resolveAuditeeScope', () => {
  it('uses dto auditees when provided on update', () => {
    expect(
      resolveAuditeeScope(
        { auditeeTeamIds: [2] },
        { auditeeTeamIds: [1], auditeeUserIds: ['u'] },
      ).auditeeTeamIds,
    ).toEqual([2]);
  });
});