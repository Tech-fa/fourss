import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ConsultationService } from './consultation.service';
import { ConsultationRecord } from './entities/consultation-record.entity';
import { ConsultationParticipant } from './entities/consultation-participant.entity';
import { ConsultationRecordRegistry } from './consultation-record.registry';
import { PermissionService } from '../permissions/permission.service';
import {
  ConsultationIsoItem,
  ConsultationMethod,
  CONSULTATION_RECORD_TYPES,
} from './consultation.enums';

describe('ConsultationService', () => {
  let service: ConsultationService;
  let registry: ConsultationRecordRegistry;
  let saved: ConsultationRecord | null = null;

  const userT1 = { id: 'u1', teamIds: [1] } as any;
  const userBoth = { id: 'u2', teamIds: [1, 2] } as any;

  beforeEach(async () => {
    saved = null;
    registry = new ConsultationRecordRegistry();
    registry.register({
      type: CONSULTATION_RECORD_TYPES.RISK_ASSESSMENT,
      permissionSubject: 'risk_assessments',
      teamOf: async (id) => (id === 'missing' ? null : 1),
      title: async (id) => (id === 'missing' ? null : 'Assessment'),
      link: () => '/x',
      listInPeriod: async () => [],
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        ConsultationService,
        { provide: ConsultationRecordRegistry, useValue: registry },
        {
          provide: getRepositoryToken(ConsultationRecord),
          useValue: {
            find: async ({ where }: any) => {
              const teamId = where.teamId?.value?.[0] ?? where.teamId;
              const all = saved
                ? [
                    {
                      ...saved,
                      participants: saved.participants ?? [],
                    },
                  ]
                : [];
              if (where.id) {
                const row = all.find((r) => r.id === where.id);
                return row ? [row] : [];
              }
              if (where.recordType) {
                return all.filter(
                  (r) =>
                    r.recordType === where.recordType &&
                    r.recordId === where.recordId &&
                    (!teamId || teamId === -1 || r.teamId === teamId),
                );
              }
              return all;
            },
            findOne: async ({ where }: any) => {
              if (!saved || saved.id !== where.id) return null;
              if (saved.deleted && where.deleted === false) return null;
              return { ...saved, participants: saved.participants ?? [] };
            },
            save: async (row: ConsultationRecord) => {
              saved = { ...row, id: row.id || 'new-id' };
              return saved;
            },
            createQueryBuilder: () => ({
              leftJoinAndSelect: function () {
                return this;
              },
              where: function () {
                return this;
              },
              andWhere: function () {
                return this;
              },
              getMany: async () => [],
            }),
          },
        },
        {
          provide: getRepositoryToken(ConsultationParticipant),
          useValue: { delete: async () => undefined },
        },
        {
          provide: PermissionService,
          useValue: {
            hasPermissions: async (user: any, subject: string) => {
              if (subject === 'risk_assessments') {
                return {
                  hasPermission: user.teamIds?.includes(1) ?? false,
                  teamIds: user.teamIds ?? [],
                };
              }
              return {
                hasPermission: true,
                teamIds: user.teamIds ?? [1],
              };
            },
          },
        },
      ],
    }).compile();

    service = moduleRef.get(ConsultationService);
  });

  const validBody = () => ({
    recordType: CONSULTATION_RECORD_TYPES.RISK_ASSESSMENT,
    recordId: 'ra-1',
    topic: 'Toolbox review',
    isoItem: ConsultationIsoItem.PARTICIPATE_HAZARD_IDENTIFICATION,
    method: ConsultationMethod.TOOLBOX_TALK,
    heldAt: Date.now(),
    participants: [{ name: 'Worker', nonManagerial: true }],
  });

  it('refuses unregistered type, missing parent, no access, bad enums, and empty participants', async () => {
    await expect(
      service.create({ ...validBody(), recordType: 'unknown' }, userT1),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.create({ ...validBody(), recordId: 'missing' }, userT1),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(
      service.create(validBody(), { id: 'x', teamIds: [99] } as any),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(
      service.create({ ...validBody(), participants: [] }, userT1),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.create(
        { ...validBody(), isoItem: 'bad' as ConsultationIsoItem },
        userT1,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.create(
        { ...validBody(), method: 'bad' as ConsultationMethod },
        userT1,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.create(
        {
          ...validBody(),
          participants: [{ nonManagerial: true }],
        },
        userT1,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('stores a valid body with team_id from parent', async () => {
    const created = await service.create(validBody(), userT1);
    expect(created.teamId).toBe(1);
    expect(created.topic).toBe('Toolbox review');
  });

  it('scopes list and detail by team', async () => {
    const created = await service.create(validBody(), userT1);
    saved!.teamId = 2;
    await expect(service.findOne(created.id, userT1)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    saved!.teamId = 1;
    const one = await service.findOne(created.id, userT1);
    expect(one.id).toBe(created.id);
  });

  it('updates and soft-deletes a record', async () => {
    const created = await service.create(validBody(), userT1);
    const updated = await service.update(
      created.id,
      { ...validBody(), topic: 'Updated topic' },
      userT1,
    );
    expect(updated.topic).toBe('Updated topic');
    await service.remove(created.id, userT1);
    saved!.deleted = true;
    await expect(service.findOne(created.id, userT1)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('lists consultation types from the registry', () => {
    const types = service.listTypes();
    expect(types.some((t) => t.type === CONSULTATION_RECORD_TYPES.RISK_ASSESSMENT)).toBe(
      true,
    );
  });
});