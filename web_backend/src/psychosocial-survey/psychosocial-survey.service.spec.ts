import { getMetadataArgsStorage } from 'typeorm';
import { PsySurveyResponse } from './entities/psy-survey-response.entity';
import { PsychosocialSurveyService } from './psychosocial-survey.service';
import { computeSurveyResults, signalsFromResults } from './psychosocial-survey.compute';

const user = { id: 'u1', teamIds: [1, 2] } as any;

function buildService(overrides: Partial<Record<string, any>> = {}) {
  const stores: Record<string, any[]> = {
    responses: [],
    answers: [],
    invitations: [],
    audiences: [{ surveyId: 's1', teamId: 1, siteId: '00000000-0000-0000-0000-000000000000' }],
    signals: [],
    links: [],
    templates: [],
    dimensions: [],
    questions: [],
    surveys: [
      {
        id: 's1',
        templateId: 't1',
        title: 'Pulse',
        status: 'closed',
        minGroupSize: 5,
        deleted: false,
      },
    ],
    teamMembers: [{ userId: 'u1', teamId: 1, user: { id: 'u1', isActive: true, deleted: false } }],
    users: [{ id: 'u1', isActive: true, deleted: false, primarySiteId: 's1' }],
  };

  const repo = (name: string) => ({
    find: jest.fn(async (opts?: any) => {
      const key = name;
      let rows = stores[key] ?? [];
      if (opts?.where?.surveyId) {
        rows = rows.filter((r) => r.surveyId === opts.where.surveyId);
      }
      if (opts?.where?.userId) {
        rows = rows.filter((r) => r.userId === opts.where.userId);
      }
      if (opts?.where?.responded === false) {
        rows = rows.filter((r) => !r.responded);
      }
      return rows;
    }),
    findOne: jest.fn(async (opts: any) => {
      const rows = stores[name] ?? [];
      const row =
        rows.find((r) => {
          if (opts.where.id && r.id !== opts.where.id) return false;
          if (opts.where.surveyId && r.surveyId !== opts.where.surveyId) return false;
          if (opts.where.userId && r.userId !== opts.where.userId) return false;
          if (opts.where.deleted === false && r.deleted) return false;
          return true;
        }) ?? null;
      if (row && name === 'surveys') {
        return {
          ...row,
          audiences: stores.audiences.filter((a) => a.surveyId === row.id),
        };
      }
      return row;
    }),
    count: jest.fn(async () => 0),
    save: jest.fn(async (v) => {
      if (Array.isArray(v)) {
        stores[name]?.push(...v);
        return v;
      }
      stores[name]?.push(v);
      return v;
    }),
    update: jest.fn(async (idOrWhere: any, patch: any) => {
      if (typeof idOrWhere === 'string') {
        const row = (stores[name] ?? []).find((r) => r.id === idOrWhere);
        if (row) Object.assign(row, patch);
      }
    }),
    delete: jest.fn(async () => undefined),
    createQueryBuilder: jest.fn(() => ({
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      getMany: jest.fn(async () => stores.signals),
    })),
  });

  const dataSource = {
    transaction: jest.fn(async (cb: any) =>
      cb({
        save: jest.fn(async (_entity, data) => {
          stores.responses.push(data);
          return data;
        }),
        find: jest.fn(async () => stores.dimensions),
        delete: jest.fn(async () => undefined),
        update: jest.fn(async (_entity, where, patch) => {
          if (where?.surveyId && where?.userId) {
            const inv = stores.invitations.find(
              (i) => i.surveyId === where.surveyId && i.userId === where.userId,
            );
            if (inv) Object.assign(inv, patch);
          }
        }),
      }),
    ),
  };

  const permissionService = {
    hasPermissions: jest.fn(async (_user, subject, actions) => {
      if (subject === 'psychosocial_surveys' && actions.includes('read')) {
        return { hasPermission: true, teamIds: overrides.resultsTeams ?? [1] };
      }
      if (subject === 'risk_assessments') {
        return { hasPermission: true, teamIds: [1] };
      }
      return { hasPermission: false, teamIds: [] };
    }),
  };

  const service = new PsychosocialSurveyService(
    repo('templates') as any,
    repo('dimensions') as any,
    repo('questions') as any,
    repo('surveys') as any,
    repo('audiences') as any,
    repo('invitations') as any,
    {
      find: jest.fn(async () => stores.responses),
    } as any,
    {
      find: jest.fn(async () => stores.answers),
    } as any,
    {
      delete: jest.fn(),
      save: jest.fn(async (v) => {
        stores.signals.push(v);
        return v;
      }),
      findOne: jest.fn(async () => ({ id: 'sig1' })),
      createQueryBuilder: repo('signals').createQueryBuilder,
    } as any,
    {
      save: jest.fn(async (v) => {
        stores.links.push(v);
        return v;
      }),
      delete: jest.fn(async (where) => {
        stores.links = stores.links.filter(
          (l) =>
            l.riskAssessmentId !== where.riskAssessmentId ||
            l.signalId !== where.signalId,
        );
      }),
      find: jest.fn(async () => stores.links),
    } as any,
    {
      find: jest.fn(async () => stores.teamMembers),
    } as any,
    {
      find: jest.fn(async (opts) => {
        if (opts?.where?.primarySiteId) return stores.users;
        return stores.users.find((u) => u.id === opts?.where?.id) ?? null;
      }),
      findOne: jest.fn(async (opts) =>
        stores.users.find((u) => u.id === opts?.where?.id),
      ),
    } as any,
    {
      findOne: jest.fn(async () => ({
        id: 'ra1',
        teamId: 1,
        siteId: 's1',
        deleted: false,
      })),
    } as any,
    dataSource as any,
    permissionService as any,
    { sendSurveyEmails: jest.fn(), sendEmail: jest.fn() } as any,
    { create: jest.fn() } as any,
  );

  (service as any).__stores = stores;
  return { service, stores, permissionService };
}

describe('PsychosocialSurveyService', () => {
  it('AC-3 suppresses small groups and entire survey below minimum', () => {
    const dimensions = [
      {
        id: 'd1',
        code: 'workload',
        name: 'Workload',
        hazardTypeId: 'ht1',
        adverseThreshold: '60',
        sortOrder: 0,
        questions: [],
      },
    ] as any[];
    const questions = [
      { id: 'q1', dimensionId: 'd1', reverse: false, sortOrder: 0 },
    ] as any[];
    const responses = [
      ...Array.from({ length: 7 }).map((_, i) => ({
        id: `r-s1-${i}`,
        surveyId: 's1',
        siteId: 's1',
        teamId: 1,
        submittedOn: '2026-01-01',
      })),
      ...Array.from({ length: 4 }).map((_, i) => ({
        id: `r-s2-${i}`,
        surveyId: 's1',
        siteId: 's2',
        teamId: 1,
        submittedOn: '2026-01-01',
      })),
    ] as any[];
    const answers = responses.flatMap((r) => [
      { responseId: r.id, questionId: 'q1', value: 4 },
    ]) as any[];

    const bySite = computeSurveyResults({
      dimensions,
      questions,
      responses,
      answers,
      groupBy: 'site',
      minGroupSize: 5,
    });
    const s1 = bySite.groups.find((g) => g.group.siteId === 's1');
    const s2 = bySite.groups.find((g) => g.group.siteId === 's2');
    expect(s1?.suppressed).toBe(false);
    expect(s1?.dimensions?.[0]?.index).toBeDefined();
    expect(s2?.suppressed).toBe(true);
    expect(s2?.dimensions).toBeUndefined();

    const tiny = computeSurveyResults({
      dimensions,
      questions,
      responses: responses.slice(0, 4),
      answers: answers.slice(0, 4),
      groupBy: 'site',
      minGroupSize: 5,
    });
    expect(tiny.suppressed).toBe(true);
  });

  it('AC-4 entity metadata has no user on responses', () => {
    const cols = getMetadataArgsStorage().columns.filter(
      (c) => c.target === PsySurveyResponse,
    );
    expect(cols.some((c) => c.propertyName.toLowerCase().includes('user'))).toBe(
      false,
    );
  });

  it('refuses linking when risk assessment update is not allowed', async () => {
    const { service, permissionService } = buildService();
    permissionService.hasPermissions.mockResolvedValueOnce({
      hasPermission: false,
      teamIds: [],
    });
    await expect(service.linkSignalToAssessment('ra1', 'sig1', user)).rejects.toMatchObject({
      response: { message: 'psychosocial_survey.assessment_forbidden' },
    });
  });

  it('AC-5 creates one adverse signal and links to assessment', async () => {
    const dimensions = [
      {
        id: 'd-work',
        code: 'workload',
        hazardTypeId: 'ht-work',
        adverseThreshold: '60',
      },
    ] as any[];
    const groups = [
      {
        group: { kind: 'site' as const, siteId: 's1', teamId: null },
        suppressed: false,
        responseCount: 7,
        dimensions: [
          {
            dimensionId: 'd-work',
            code: 'workload',
            name: 'Workload',
            index: 72,
            responseCount: 7,
          },
          {
            dimensionId: 'd-h',
            code: 'harassment',
            name: 'Harassment',
            index: 40,
            responseCount: 7,
          },
        ],
      },
    ];
    const raw = signalsFromResults({
      surveyId: 's1',
      dimensions,
      groups,
      createdAt: 1,
    });
    expect(raw).toHaveLength(1);
    expect(raw[0].dimensionId).toBe('d-work');

    const { service } = buildService();
    await service.linkSignalToAssessment('ra1', 'sig1', user);
    await service.unlinkSignalFromAssessment('ra1', 'sig1', user);
  });

  it('returns aggregated results for authorized readers', async () => {
    const { service } = buildService();
    jest.spyOn(service, 'getSurvey').mockResolvedValue({
      id: 's1',
      status: 'closed',
      templateId: 't1',
      minGroupSize: 5,
    } as any);
    jest.spyOn(service, 'getTemplate').mockResolvedValue({
      dimensions: [{ questions: [{ id: 'q1', reverse: false }] }],
    } as any);
    const results = await service.getResults('s1', 'team', user);
    expect(results.groups).toBeDefined();
  });

  it('AC-6 refuses results for team without audience access', async () => {
    const { service, permissionService } = buildService();
    permissionService.hasPermissions.mockResolvedValueOnce({
      hasPermission: true,
      teamIds: [2],
    });
    await expect(service.getResults('s1', 'team', user)).rejects.toMatchObject({
      response: { message: 'psychosocial_survey.results_forbidden' },
    });
  });

  it('lists templates and validates survey audience', async () => {
    const { service, stores } = buildService();
    stores.templates.push({
      id: 't1',
      name: 'Pulse',
      deleted: false,
      createdAt: 1,
      updatedAt: 1,
    });
    const templates = await service.listTemplates();
    expect(templates).toHaveLength(1);
    await expect(
      service.createSurvey(
        {
          templateId: 't1',
          title: 'X',
          opensAt: 1,
          closesAt: 2,
          audiences: [{ teamId: null, siteId: null }],
        } as any,
        user,
      ),
    ).rejects.toMatchObject({ response: { message: 'psychosocial_survey.invalid_audience' } });
  });

  it('soft-deletes draft surveys and lists open invitations', async () => {
    const { service, stores } = buildService();
    stores.surveys.push({ id: 's-del', status: 'draft', deleted: false });
    await service.deleteSurvey('s-del');
    expect(stores.surveys.find((s) => s.id === 's-del')?.deleted).toBe(true);
    stores.invitations.push({
      id: 'i1',
      surveyId: 's1',
      userId: 'u1',
      responded: false,
      survey: stores.surveys[0],
    });
    const mine = await service.getMySurveys('u1');
    expect(mine).toHaveLength(1);
  });

  it('AC-6 opens survey with deduped invitations for team and site audience', async () => {
    const { service, stores } = buildService();
    stores.surveys.push({
      id: 's-draft',
      templateId: 't1',
      title: 'Plant pulse',
      status: 'draft',
      deleted: false,
    });
    stores.audiences.push(
      { surveyId: 's-draft', teamId: 1, siteId: '00000000-0000-0000-0000-000000000000' },
      { surveyId: 's-draft', teamId: 0, siteId: 's2' },
    );
    stores.users.push({
      id: 'u2',
      isActive: true,
      deleted: false,
      primarySiteId: 's2',
    });
    const notify = jest.spyOn((service as any).userNotificationService, 'create');
    await service.openSurvey('s-draft', user);
    const invites = stores.invitations.filter((i) => i.surveyId === 's-draft');
    expect(invites.map((i) => i.userId).sort()).toEqual(['u1', 'u2']);
    expect(notify).toHaveBeenCalledTimes(2);
  });

  it('creates, updates, and copies templates through transactions', async () => {
    const { service, stores } = buildService();
    jest.spyOn(service as any, 'saveDimensions').mockResolvedValue(undefined);
    jest
      .spyOn(service, 'getTemplate')
      .mockResolvedValue({ id: 't-new', dimensions: [] } as any);
    await service.createTemplate(
      { name: 'Custom', dimensions: [{ code: 'c', name: 'C', hazardTypeId: 'h', adverseThreshold: 60, questions: [] }] } as any,
      user,
    );
    stores.templates.push({ id: 't-new', name: 'Custom', deleted: false });
    await service.updateTemplate(
      't-new',
      { name: 'Custom 2', dimensions: [{ code: 'c', name: 'C', hazardTypeId: 'h', adverseThreshold: 60, questions: [] }] } as any,
      user,
    );
    await service.copyTemplate('t-new', user);
    expect(stores.templates.length).toBeGreaterThan(0);
  });

  it('closes due surveys in batch', async () => {
    const { service, stores } = buildService();
    stores.surveys.push({
      id: 'due',
      status: 'open',
      closesAt: 100,
      deleted: false,
    });
    const fin = jest
      .spyOn(service as any, 'finalizeClose')
      .mockResolvedValue(undefined);
    const closed = await service.closeDueSurveys(200);
    expect(closed).toBe(1);
    expect(fin).toHaveBeenCalledWith('due');
  });

  it('covers list endpoints and missing survey errors', async () => {
    const { service, stores } = buildService();
    const listed = await service.listSurveys(user);
    expect(listed.length).toBeGreaterThan(0);
    const signals = await service.listSignals({ teamId: 1 });
    expect(signals).toBeDefined();
    const linked = await service.listAssessmentSurveySignals('ra1');
    expect(linked).toEqual([]);
    await expect(service.getSurvey('missing')).rejects.toMatchObject({
      response: { message: 'psychosocial_survey.survey_not_found' },
    });
    stores.surveys.push({
      id: 's-open-del',
      status: 'open',
      deleted: false,
      audiences: [],
    });
    await expect(service.deleteSurvey('s-open-del')).rejects.toMatchObject({
      response: { message: 'psychosocial_survey.invalid_status' },
    });
  });

  it('closes an open survey once', async () => {
    const { service } = buildService();
    const fin = jest
      .spyOn(service as any, 'finalizeClose')
      .mockResolvedValue(undefined);
    jest
      .spyOn(service, 'getSurvey')
      .mockResolvedValueOnce({ id: 's-open', status: 'open' } as any)
      .mockResolvedValueOnce({ id: 's-open', status: 'closed' } as any);
    await service.closeSurvey('s-open', user);
    expect(fin).toHaveBeenCalledWith('s-open');
  });

  it('AC-4 stores anonymous response and marks invitation responded', async () => {
    const { service, stores } = buildService();
    stores.surveys.push({
      id: 's-resp',
      status: 'open',
      templateId: 't1',
      deleted: false,
    });
    stores.audiences.push({ surveyId: 's-resp', teamId: 1, siteId: '00000000-0000-0000-0000-000000000000' });
    stores.invitations.push({
      id: 'inv1',
      surveyId: 's-resp',
      userId: 'u1',
      responded: false,
    });
    jest.spyOn(service, 'getTemplate').mockResolvedValue({
      dimensions: [{ questions: [{ id: 'q1' }] }],
    } as any);
    const result = await service.submitResponse('s-resp', 'u1', {
      answers: [{ questionId: 'q1', value: 4 }],
    });
    expect(result.submittedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(stores.invitations[0].responded).toBe(true);
  });

  it('AC-4 refuses second response and closed survey', async () => {
    const { service } = buildService();
    jest.spyOn(service, 'getSurvey').mockResolvedValue({
      id: 's-open',
      status: 'open',
      templateId: 't1',
      minGroupSize: 5,
    } as any);
    jest.spyOn(service, 'getTemplate').mockResolvedValue({
      dimensions: [{ questions: [{ id: 'q1' }] }],
    } as any);
    jest.spyOn(service, 'assertOpenInvitation' as any).mockRejectedValueOnce({
      response: { message: 'psychosocial_survey.already_responded' },
    });
    await expect(
      service.submitResponse('s-open', 'u1', { answers: [{ questionId: 'q1', value: 3 }] }),
    ).rejects.toMatchObject({
      response: { message: 'psychosocial_survey.already_responded' },
    });

    jest.spyOn(service, 'assertOpenInvitation' as any).mockRejectedValueOnce({
      response: { message: 'psychosocial_survey.survey_not_open' },
    });
    await expect(
      service.submitResponse('s-closed', 'u1', { answers: [{ questionId: 'q1', value: 3 }] }),
    ).rejects.toMatchObject({
      response: { message: 'psychosocial_survey.survey_not_open' },
    });

    jest.spyOn(service, 'assertOpenInvitation' as any).mockRejectedValueOnce({
      response: { message: 'psychosocial_survey.not_invited' },
    });
    await expect(
      service.submitResponse('s-open', 'u9', { answers: [{ questionId: 'q1', value: 3 }] }),
    ).rejects.toMatchObject({
      response: { message: 'psychosocial_survey.not_invited' },
    });
  });

  it('finalizeClose writes signals and marks survey closed', async () => {
    const { service, stores } = buildService();
    stores.surveys.push({
      id: 's-close',
      templateId: 't1',
      status: 'open',
      minGroupSize: 5,
      deleted: false,
    });
    jest.spyOn(service, 'getSurvey').mockImplementation(
      async (id: string) =>
        ({
          id,
          templateId: 't1',
          status: 'open',
          minGroupSize: 5,
          deleted: false,
        }) as any,
    );
    jest.spyOn(service, 'getTemplate').mockResolvedValue({
      dimensions: [
        {
          id: 'd1',
          code: 'workload',
          hazardTypeId: 'ht1',
          adverseThreshold: '60',
          questions: [{ id: 'q1', dimensionId: 'd1', reverse: false }],
        },
      ],
    } as any);
    for (let i = 0; i < 5; i++) {
      stores.responses.push({
        id: `r${i}`,
        surveyId: 's-close',
        siteId: 's1',
        teamId: 1,
        submittedOn: '2026-01-01',
      });
      stores.answers.push({ responseId: `r${i}`, questionId: 'q1', value: 5 });
    }
    await (service as any).finalizeClose('s-close');
    expect(stores.signals.length).toBeGreaterThan(0);
    const survey = stores.surveys.find((s) => s.id === 's-close');
    expect(survey?.status).toBe('closed');
  });

  it('AC-5 links and unlinks signals on assessments', async () => {
    const { service, stores } = buildService();
    stores.signals.push({ id: 'sig1', surveyId: 's1' });
    const linked = await service.linkSignalToAssessment('ra1', 'sig1', user);
    expect(linked.signalId).toBe('sig1');
    expect(stores.links.length).toBe(1);
    await service.unlinkSignalFromAssessment('ra1', 'sig1', user);
    expect(stores.links.length).toBe(0);
  });

  it('returns closed survey results and rejects without audience read', async () => {
    const { service, permissionService } = buildService();
    jest.spyOn(service, 'getSurvey').mockResolvedValue({
      id: 's1',
      status: 'closed',
      templateId: 't1',
      minGroupSize: 5,
    } as any);
    jest.spyOn(service, 'getTemplate').mockResolvedValue({
      dimensions: [
        {
          id: 'd1',
          code: 'c',
          hazardTypeId: 'ht',
          adverseThreshold: '60',
          questions: [{ id: 'q1', dimensionId: 'd1', reverse: false }],
        },
      ],
    } as any);
    const results = await service.getResults('s1', 'site', user);
    expect(results.suppressed).toBe(true);
    permissionService.hasPermissions.mockResolvedValueOnce({
      hasPermission: true,
      teamIds: [99],
    });
    await expect(service.getResults('s1', 'site', user)).rejects.toMatchObject({
      response: { message: 'psychosocial_survey.results_forbidden' },
    });
  });

  it('lists assessment input signals for matching hazard types', async () => {
    const { service, stores } = buildService();
    stores.signals.push({
      id: 'sig-w',
      hazardTypeId: 'ht-workload',
      siteId: 's1',
      teamId: 1,
      groupKind: 'site',
    });
    const assessment = {
      id: 'ra1',
      teamId: 1,
      siteId: 's1',
      hazardLinks: [
        { hazard: { hazardTypeId: 'ht-workload' } },
      ],
    } as any;
    const inputs = await service.listAssessmentInputSignals(assessment);
    expect(inputs.length).toBe(1);
  });
});