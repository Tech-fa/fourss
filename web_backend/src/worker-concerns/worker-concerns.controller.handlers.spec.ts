import 'reflect-metadata';
import { WorkerConcernsController } from './worker-concerns.controller';

jest.mock('../util/helper-util', () => ({
  formatResponse: jest.fn((_logger, promise) => promise),
}));

function mockRes() {
  return { status: jest.fn().mockReturnThis(), json: jest.fn() };
}

describe('WorkerConcernsController handlers', () => {
  const service = new Proxy(
    {},
    {
      get: () => jest.fn().mockResolvedValue({ id: 'ok' }),
    },
  );
  const controller = new WorkerConcernsController(service as any);
  const req = {
    user: { id: 'u1', teamIds: [1], clientId: 'c1' },
    params: { id: 'wc-1' },
    query: { page: 1, perPage: 10 },
  };
  const res = mockRes();

  const calls: Array<() => Promise<unknown>> = [
    () => controller.create({} as any, [], req, res),
    () => controller.listMy(req, res),
    () => controller.track({ code: 'ABCD2345EFGH' }, req, res),
    () =>
      controller.list(
        { page: 1, perPage: 10 } as any,
        {} as any,
        req,
        res,
      ),
    () => controller.getSettings(req, res),
    () => controller.updateSettings({ handlingTeamId: 1 }, req, res),
    () => controller.detail('wc-1', req, res),
    () => controller.update('wc-1', {}, req, res),
    () => controller.setStatus('wc-1', { status: 'under_review' } as any, req, res),
    () => controller.setResponse('wc-1', { response: 'Done' }, req, res),
    () => controller.remove('wc-1', req, res),
  ];

  it.each(calls.map((fn, index) => [index, fn] as const))(
    'executes handler #%i',
    async (_index, fn) => {
      await fn();
    },
  );
});