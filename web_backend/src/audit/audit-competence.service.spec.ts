import { BadRequestException } from '@nestjs/common';
import { AuditCompetenceService } from './audit-competence.service';
import { UploadPolicy } from '../common/upload-policy';

describe('AuditCompetenceService', () => {
  const recordRepository = {
    find: jest.fn(),
    findOne: jest.fn(),
    findOneOrFail: jest.fn(),
    save: jest.fn(),
    create: jest.fn((x) => x),
    createQueryBuilder: jest.fn(),
  };
  const settingsRepository = {
    findOne: jest.fn(),
    save: jest.fn(),
    create: jest.fn((x) => x),
  };
  const personnelRepository = { findOne: jest.fn(), find: jest.fn() };
  const teamMemberRepository = {
    createQueryBuilder: jest.fn(),
  };
  const roleRepository = { find: jest.fn() };
  const orgTeamMemberRepository = { find: jest.fn() };
  const fileService = { uploadFile: jest.fn() };
  const fileRepository = { findOne: jest.fn() };

  const service = new AuditCompetenceService(
    recordRepository as any,
    settingsRepository as any,
    personnelRepository as any,
    teamMemberRepository as any,
    roleRepository as any,
    orgTeamMemberRepository as any,
    fileService as any,
    fileRepository as any,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    recordRepository.create.mockImplementation((x) => x);
    settingsRepository.create.mockImplementation((x) => x);
    settingsRepository.save.mockImplementation(async (row) => row);
  });

  it('getPersonnelCompetence lists performed audits in terminal statuses (AC-5)', async () => {
    personnelRepository.findOne.mockResolvedValue({ id: 'p1', deleted: false });
    recordRepository.find.mockResolvedValue([
      { id: 'r1', kind: 'training', title: 'ISO 19011', deleted: false },
    ]);
    const qb = {
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue([
        {
          auditInstanceId: 'i1',
          auditRoleId: 'role1',
          auditInstance: { auditId: 'PRG-1', status: 'CLOSED', startDate: 1 },
          auditRole: { name: 'Lead Auditor' },
        },
      ]),
    };
    teamMemberRepository.createQueryBuilder.mockReturnValue(qb);
    const result = await service.getPersonnelCompetence('p1');
    expect(result.records).toHaveLength(1);
    expect(result.auditsPerformed).toHaveLength(1);
  });

  it('ensureSettingsRow seeds id=1 when missing', async () => {
    settingsRepository.findOne.mockResolvedValue(null);
    settingsRepository.save.mockImplementation(async (row) => row);
    const row = await service.ensureSettingsRow();
    expect(row.leadRequiresCompetence).toBe(true);
  });

  it('updateAuditSettings toggles lead rule', async () => {
    settingsRepository.findOne.mockResolvedValue({
      id: 1,
      leadRequiresCompetence: true,
      updatedAt: 0,
    });
    settingsRepository.save.mockImplementation(async (row) => row);
    const out = await service.updateAuditSettings(
      { leadRequiresCompetence: false },
      { id: 'u1' } as any,
    );
    expect(out.leadRequiresCompetence).toBe(false);
  });

  it('buildTeamMemberPlan resolves lead flag from role', async () => {
    personnelRepository.find.mockResolvedValue([{ id: 'p1', userId: 'u1' }]);
    roleRepository.find.mockResolvedValue([{ id: 'r1', isLead: true }]);
    orgTeamMemberRepository.find.mockResolvedValue([{ userId: 'u1', teamId: 3 }]);
    const plan = await service.buildTeamMemberPlan([
      { auditPersonnel: { id: 'p1' }, auditRole: { id: 'r1' } },
    ]);
    expect(plan[0].roleIsLead).toBe(true);
    expect(plan[0].personnelTeamIds).toEqual([3]);
  });

  it('rejects disallowed upload via UploadPolicy (AC-5)', async () => {
    personnelRepository.findOne.mockResolvedValue({ id: 'p1', deleted: false });
    jest.spyOn(UploadPolicy, 'check').mockRejectedValue(new Error('denied'));
    await expect(
      service.createCompetenceRecord(
        'p1',
        { kind: 'auditor_certificate', title: 'Cert', result: null } as any,
        { id: 'u1' } as any,
        {
          originalname: 'malware.exe',
          mimetype: 'application/octet-stream',
          buffer: Buffer.from('MZ'),
        } as any,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('loadCompetenceByPersonnelIds groups records', async () => {
    recordRepository.find.mockResolvedValue([
      { auditPersonnelId: 'p1', id: 'r1' },
      { auditPersonnelId: 'p2', id: 'r2' },
    ]);
    const map = await service.loadCompetenceByPersonnelIds(['p1', 'p2']);
    expect(map.get('p1')).toHaveLength(1);
    expect(map.get('p2')).toHaveLength(1);
    expect(await service.loadCompetenceByPersonnelIds([])).toEqual(new Map());
  });

  it('getAuditSettings and leadRequiresCompetence read settings row', async () => {
    settingsRepository.findOne.mockResolvedValue({
      id: 1,
      leadRequiresCompetence: false,
      updatedAt: 42,
    });
    expect(await service.getAuditSettings()).toEqual({
      leadRequiresCompetence: false,
      updatedAt: 42,
    });
    expect(await service.leadRequiresCompetence()).toBe(false);
  });

  it('creates competence record with file upload', async () => {
    personnelRepository.findOne.mockResolvedValue({ id: 'p1', deleted: false });
    jest.spyOn(UploadPolicy, 'check').mockResolvedValue(undefined);
    fileService.uploadFile.mockResolvedValue('stored-file-key');
    fileRepository.findOne.mockResolvedValue({ id: 'f1', fileUrl: 'stored-file-key' });
    recordRepository.findOneOrFail = jest.fn().mockResolvedValue({
      id: 'rec1',
      kind: 'training',
      title: 'T',
      file: { id: 'f1', originalName: 'doc.pdf' },
    });
    const out = await service.createCompetenceRecord(
      'p1',
      { kind: 'training', title: 'ISO 19011' } as any,
      { id: 'u1' } as any,
      {
        originalname: 'doc.pdf',
        mimetype: 'application/pdf',
        buffer: Buffer.from('%PDF'),
      } as any,
    );
    expect(out.file?.id).toBe('f1');
    expect(recordRepository.save).toHaveBeenCalled();
  });

  it('updates and soft-deletes competence records', async () => {
    const row = {
      id: 'rec1',
      kind: 'evaluation',
      title: 'Old',
      result: 'satisfactory',
      deleted: false,
      updatedAt: 0,
    };
    recordRepository.findOne.mockResolvedValue(row);
    recordRepository.findOneOrFail = jest.fn().mockResolvedValue({
      ...row,
      title: 'New',
      file: null,
    });
    const updated = await service.updateCompetenceRecord(
      'p1',
      'rec1',
      { title: 'New' } as any,
      { id: 'u1' } as any,
    );
    expect(updated.title).toBe('New');
    recordRepository.findOne.mockResolvedValue(row);
    await expect(
      service.deleteCompetenceRecord('p1', 'rec1'),
    ).resolves.toEqual({ id: 'rec1' });
    expect(row.deleted).toBe(true);
  });

  it('validateRecordDto rejects invalid kind and evaluation without result', async () => {
    personnelRepository.findOne.mockResolvedValue({ id: 'p1', deleted: false });
    await expect(
      service.createCompetenceRecord(
        'p1',
        { kind: 'bogus', title: 'X' } as any,
        { id: 'u1' } as any,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.createCompetenceRecord(
        'p1',
        { kind: 'evaluation', title: 'Eval' } as any,
        { id: 'u1' } as any,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});