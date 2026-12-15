import { BadRequestException } from '@nestjs/common';
import { AuditService } from './audit.service';

describe('AuditService impartiality and lead guards', () => {
  const competence = {
    buildTeamMemberPlan: jest.fn(),
    loadCompetenceByPersonnelIds: jest.fn(),
    leadRequiresCompetence: jest.fn(),
  };
  const service = Object.create(AuditService.prototype) as AuditService;
  beforeEach(() => {
    jest.resetAllMocks();
    (service as any).auditCompetenceService = competence;
    competence.loadCompetenceByPersonnelIds.mockResolvedValue(new Map());
    competence.leadRequiresCompetence.mockResolvedValue(true);
  });

  it('refuses when impartiality conflicts lack reasons (AC-2)', async () => {
    competence.buildTeamMemberPlan.mockResolvedValue([
      {
        auditPersonnelId: 'p1',
        auditRoleId: 'r1',
        userId: 'u1',
        personnelTeamIds: [1],
        roleIsLead: false,
      },
    ]);
    await expect(
      (service as any).runInstanceTeamGuards(
        [{ auditPersonnel: { id: 'p1' }, auditRole: { id: 'r1' } }],
        { auditeeTeamIds: [1], auditeeUserIds: [] },
        undefined,
        Date.now(),
        { id: 'user-1' },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('stores impartiality fields when reasons provided (AC-2)', async () => {
    competence.buildTeamMemberPlan.mockResolvedValue([
      {
        auditPersonnelId: 'p1',
        auditRoleId: 'r1',
        userId: 'u1',
        personnelTeamIds: [1],
        roleIsLead: false,
      },
    ]);
    const guard = await (service as any).runInstanceTeamGuards(
      [{ auditPersonnel: { id: 'p1' }, auditRole: { id: 'r1' } }],
      { auditeeTeamIds: [1], auditeeUserIds: [] },
      [{ auditPersonnelId: 'p1', reason: 'Approved by programme manager' }],
      Date.now(),
      { id: 'user-1' },
    );
    const row = (service as any).mapTeamMemberEntity(
      { auditPersonnel: { id: 'p1' }, auditRole: { id: 'r1' } },
      guard,
      { id: 'user-1' },
      100,
    );
    expect(row.impartialityConflicts).toEqual([
      { kind: 'own_team', teamId: 1 },
    ]);
    expect(row.impartialityReason).toBe('Approved by programme manager');
  });

  it('requires reason when auditees change creates new conflict (AC-3)', async () => {
    competence.buildTeamMemberPlan.mockResolvedValue([
      {
        auditPersonnelId: 'p3',
        auditRoleId: 'r-a',
        userId: 'u3',
        personnelTeamIds: [2],
        roleIsLead: false,
      },
    ]);
    await expect(
      (service as any).runInstanceTeamGuards(
        [{ auditPersonnel: { id: 'p3' }, auditRole: { id: 'r-a' } }],
        { auditeeTeamIds: [1, 2], auditeeUserIds: [] },
        undefined,
        Date.now(),
        { id: 'user-1' },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    const ok = await (service as any).runInstanceTeamGuards(
      [{ auditPersonnel: { id: 'p3' }, auditRole: { id: 'r-a' } }],
      { auditeeTeamIds: [1, 2], auditeeUserIds: [] },
      [{ auditPersonnelId: 'p3', reason: 'Documented exception for Q2' }],
      Date.now(),
      { id: 'user-1' },
    );
    expect(ok.violations[0].auditPersonnelId).toBe('p3');
  });

  it('refuses non-competent lead when enforcement on (AC-4)', async () => {
    competence.buildTeamMemberPlan.mockResolvedValue([
      {
        auditPersonnelId: 'p1',
        auditRoleId: 'lead-role',
        userId: 'u1',
        personnelTeamIds: [],
        roleIsLead: true,
      },
    ]);
    competence.loadCompetenceByPersonnelIds.mockResolvedValue(
      new Map([
        [
          'p1',
          [
            {
              kind: 'lead_auditor_certificate',
              expiresOn: Date.UTC(2027, 5, 30),
            },
            {
              kind: 'evaluation',
              issuedOn: Date.UTC(2027, 0, 1),
              result: 'satisfactory',
            },
          ],
        ],
      ]),
    );
    await expect(
      (service as any).runInstanceTeamGuards(
        [{ auditPersonnel: { id: 'p1' }, auditRole: { id: 'lead-role' } }],
        { auditeeTeamIds: [], auditeeUserIds: [] },
        undefined,
        Date.UTC(2027, 6, 15),
        { id: 'user-1' },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});