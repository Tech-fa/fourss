import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConsultationService } from './consultation.service';
import { ConsultationRecord } from './entities/consultation-record.entity';
import { ConsultationParticipant } from './entities/consultation-participant.entity';
import { ConsultationRecordRegistry } from './consultation-record.registry';
import { PermissionService } from '../permissions/permission.service';
import { CONSULTATION_RECORD_TYPES } from './consultation.enums';

describe('ConsultationService participation report', () => {
  let service: ConsultationService;
  let registry: ConsultationRecordRegistry;

  const riskParents = [
    ...Array.from({ length: 10 }, (_, i) => ({
      id: `ra-${i}`,
      createdAt: 1000 + i,
      title: `RA ${i}`,
    })),
  ];
  const invParents = Array.from({ length: 5 }, (_, i) => ({
    id: `inv-${i}`,
    createdAt: 2000 + i,
    title: `Inv ${i}`,
  }));

  const consultations = [
    ...[0, 1, 2, 3].map((i) => ({
      recordId: `ra-${i}`,
      recordType: CONSULTATION_RECORD_TYPES.RISK_ASSESSMENT,
      participants: [{ nonManagerial: true }],
    })),
    {
      recordId: 'ra-4',
      recordType: CONSULTATION_RECORD_TYPES.RISK_ASSESSMENT,
      participants: [{ nonManagerial: false }],
    },
    ...[0, 1, 2].map((i) => ({
      recordId: `inv-${i}`,
      recordType: CONSULTATION_RECORD_TYPES.NC_INVESTIGATION,
      participants: [{ nonManagerial: true }],
    })),
  ];

  beforeEach(async () => {
    registry = new ConsultationRecordRegistry();
    registry.register({
      type: CONSULTATION_RECORD_TYPES.RISK_ASSESSMENT,
      permissionSubject: 'risk_assessments',
      participationTracked: true,
      teamOf: async () => 1,
      title: async (id) => riskParents.find((p) => p.id === id)?.title ?? null,
      link: (id) => `/ra/${id}`,
      listInPeriod: async () => riskParents,
    });
    registry.register({
      type: CONSULTATION_RECORD_TYPES.NC_INVESTIGATION,
      permissionSubject: 'investigations',
      participationTracked: true,
      teamOf: async () => 1,
      title: async (id) => invParents.find((p) => p.id === id)?.title ?? null,
      link: (id) => `/inv/${id}`,
      listInPeriod: async () => invParents,
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        ConsultationService,
        { provide: ConsultationRecordRegistry, useValue: registry },
        {
          provide: getRepositoryToken(ConsultationRecord),
          useValue: {
            createQueryBuilder: () => {
              let recordType: string | null = null;
              const all = consultations.map((c, idx) => ({
                id: `c-${idx}`,
                recordType: c.recordType,
                recordId: c.recordId,
                participants: c.participants.map((p, pi) => ({
                  id: `p-${idx}-${pi}`,
                  nonManagerial: p.nonManagerial,
                })),
              }));
              const chain = {
                leftJoinAndSelect: () => chain,
                where: () => chain,
                andWhere: (clause: string, params?: { recordType?: string }) => {
                  if (clause.includes('record_type') && params?.recordType) {
                    recordType = params.recordType;
                  }
                  return chain;
                },
                getMany: async () =>
                  recordType
                    ? all.filter((c) => c.recordType === recordType)
                    : all,
              };
              return chain;
            },
          },
        },
        {
          provide: getRepositoryToken(ConsultationParticipant),
          useValue: {},
        },
        {
          provide: PermissionService,
          useValue: {
            hasPermissions: async () => ({
              hasPermission: true,
              teamIds: [1],
            }),
          },
        },
      ],
    }).compile();

    service = moduleRef.get(ConsultationService);
  });

  it('returns exact participation counts for risk assessments and investigations', async () => {
    const report = await service.participationReport(0, 9999, {
      id: 'u1',
      teamIds: [1],
    } as any);
    const risk = report.rows.find(
      (r) => r.recordType === CONSULTATION_RECORD_TYPES.RISK_ASSESSMENT,
    );
    const inv = report.rows.find(
      (r) => r.recordType === CONSULTATION_RECORD_TYPES.NC_INVESTIGATION,
    );
    expect(risk?.totalInPeriod).toBe(10);
    expect(risk?.withWorkerParticipation).toBe(4);
    expect(risk?.participationPercent).toBe(40.0);
    expect(risk?.withoutParticipation).toHaveLength(6);
    expect(inv?.totalInPeriod).toBe(5);
    expect(inv?.withWorkerParticipation).toBe(3);
    expect(inv?.participationPercent).toBe(60.0);
    expect(inv?.withoutParticipation).toHaveLength(2);
  });

  it('includes a later registered tracked type without report code changes', async () => {
    registry.register({
      type: 'future_type',
      permissionSubject: 'future',
      participationTracked: true,
      teamOf: async () => 1,
      title: async () => 'x',
      link: () => '/f',
      listInPeriod: async () => [{ id: 'f1', createdAt: 1, title: 'F' }],
    });
    const report = await service.participationReport(0, 9999, {
      id: 'u1',
      teamIds: [1],
    } as any);
    expect(report.rows.some((r) => r.recordType === 'future_type')).toBe(true);
  });
});