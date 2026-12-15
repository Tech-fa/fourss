import {
  conflictsEqual,
  conflictsFor,
  impartialityConflictKey,
  isValidImpartialityReason,
} from './impartiality';

describe('conflictsFor', () => {
  const base = {
    auditeeTeamIds: [10],
    auditeeUserIds: ['user-auditee'],
    personnelTeamIds: [20],
  };

  it('returns own_team when user belongs to an auditee team', () => {
    const conflicts = conflictsFor('u1', {
      ...base,
      auditeeTeamIds: [20],
      personnelTeamIds: [20],
    });
    expect(conflicts).toEqual([{ kind: 'own_team', teamId: 20 }]);
  });

  it('returns own_work when user is an auditee user', () => {
    const conflicts = conflictsFor('user-auditee', {
      ...base,
      auditeeUserIds: ['user-auditee'],
      personnelTeamIds: [],
    });
    expect(conflicts).toEqual([{ kind: 'own_work', userId: 'user-auditee' }]);
  });

  it('returns empty for external personnel without user id', () => {
    expect(conflictsFor(null, base)).toEqual([]);
    expect(conflictsFor(undefined, base)).toEqual([]);
  });
});

describe('impartialityConflictKey and conflictsEqual', () => {
  it('compares conflict sets', () => {
    const a = [{ kind: 'own_team' as const, teamId: 1 }];
    const b = [{ kind: 'own_team' as const, teamId: 1 }];
    expect(impartialityConflictKey(a[0])).toBe('own_team:1');
    expect(conflictsEqual(a, b)).toBe(true);
  });
});

describe('isValidImpartialityReason', () => {
  it('accepts 3–2000 characters', () => {
    expect(isValidImpartialityReason('yes')).toBe(true);
    expect(isValidImpartialityReason('ab')).toBe(false);
  });
});