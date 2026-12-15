import 'reflect-metadata';
import { RiskController } from './risk.controller';

jest.mock('../util/helper-util', () => ({
  formatResponse: jest.fn((_logger, promise) => promise),
}));

function mockRes() {
  return { status: jest.fn().mockReturnThis(), json: jest.fn() };
}

describe('RiskController handlers', () => {
  const service = new Proxy(
    {},
    {
      get: () => jest.fn().mockResolvedValue({ id: 'ok' }),
    },
  );
  const controller = new RiskController(service as any, {
    listAssessmentSurveySignals: jest.fn(),
    linkSignalToAssessment: jest.fn(),
    unlinkSignalFromAssessment: jest.fn(),
  } as any);
  const req = {
    user: { id: 'u1', teamIds: [1] },
    params: { id: 'ra-1', riskId: 'risk-1', actionId: 'act-1' },
    query: { page: 1, perPage: 10 },
  };
  const res = mockRes();

  const calls: Array<() => Promise<unknown>> = [
    () => controller.findAll('1', res, req),
    () => controller.findOne('s-1', res, req),
    () => controller.create({ title: 'm' } as any, res, req),
    () => controller.update('s-1', {} as any, res, req),
    () => controller.remove('s-1', res, req),
    () => controller.findAllFactors(res, req),
    () => controller.createFactor({ title: 'f', scales: [] }, res, req),
    () => controller.updateFactor('f-1', { title: 'f', scales: [] }, res, req),
    () => controller.removeFactor('f-1', res, req),
    () => controller.findFactor('f-1', res, req),
    () => controller.findAllRanges(res, req),
    () => controller.findRange('r-1', res, req),
    () => controller.createRange({ title: 'r', colour: '#000' }, res, req),
    () => controller.updateRange('r-1', { title: 'r', colour: '#000' }, res, req),
    () => controller.removeRange('r-1', res, req),
    () => controller.findAllRiskTypes(res, req, {}),
    () => controller.findRiskType('t-1', res, req),
    () => controller.createRiskType({ name: 't' }, res, req),
    () => controller.updateRiskType('t-1', { name: 't' }, res, req),
    () => controller.deleteRiskType('t-1', res, req),
    () => controller.findAllActivities(res, req),
    () => controller.findActivity('a-1', res, req),
    () => controller.createActivity({ name: 'a' }, res, req),
    () => controller.updateActivity('a-1', { name: 'a' }, res, req),
    () => controller.removeActivity('a-1', res, req),
    () => controller.findAllRiskAssessments(res, req, { page: 1, perPage: 10 }, {}),
    () => controller.findRiskAssessment('ra-1', res, req),
    () => controller.createRiskAssessment({} as any, res, req),
    () => controller.updateRiskAssessment('ra-1', {} as any, res, req),
    () => controller.removeRiskAssessment('ra-1', res, req),
    () => controller.findAllRisks(res, req, { page: 1, perPage: 10 }, {}),
    () => controller.findRisk('risk-1', res, req),
    () => controller.createRisk({} as any, res, req),
    () => controller.updateRisk('risk-1', {} as any, res, req),
    () => controller.removeRisk('risk-1', res, req),
    () =>
      controller.assignRpn(
        'risk-1',
        { type: 'initial', scaleIds: [] },
        res,
        req,
      ),
    () => controller.updateRiskStatus('risk-1', { status: 'open' } as any, res, req),
    () => controller.findAllRiskImmediateActions('risk-1', {}, res, req),
    () => controller.findRiskImmediateAction('act-1', res, req),
    () =>
      controller.createRiskImmediateAction(
        'risk-1',
        { description: 'd', assigned_to_id: 'u2' },
        res,
        req,
      ),
    () => controller.updateRiskImmediateAction('act-1', {}, res, req),
    () =>
      controller.updateRiskImmediateActionStatus(
        'act-1',
        { status: 'open' } as any,
        res,
        req,
      ),
    () => controller.removeRiskImmediateAction('act-1', res, req),
    () => controller.createRiskImmediateActionEvidence('act-1', {} as any, res, req),
    () => controller.removeRiskImmediateActionEvidence('ev-1', res, req),
    () => controller.createRiskImmediateActionComment('act-1', { text: 'hi' } as any, res, req),
    () => controller.removeRiskImmediateActionComment('c-1', res, req),
  ];

  it.each(calls.map((fn, index) => [index, fn] as const))(
    'executes handler #%i',
    async (_index, fn) => {
      await fn();
    },
  );
});