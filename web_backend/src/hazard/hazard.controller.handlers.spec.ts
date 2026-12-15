import 'reflect-metadata';
import { HazardController } from './hazard.controller';

jest.mock('../util/helper-util', () => ({
  formatResponse: jest.fn((_logger, promise) => promise),
}));

function mockRes() {
  return {
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
    setHeader: jest.fn(),
    send: jest.fn(),
  };
}

describe('HazardController handlers', () => {
  const service = new Proxy(
    {},
    {
      get: () => jest.fn().mockResolvedValue({ id: 'ok' }),
    },
  );
  const exportService = new Proxy(
    {},
    { get: () => jest.fn().mockResolvedValue(Buffer.from('xlsx')) },
  );
  const controller = new HazardController(service as any, exportService as any);
  const req = { user: { id: 'u1', teamIds: [1] }, params: { id: 'h-1' }, query: {} };
  const res = mockRes();

  const calls: Array<() => Promise<unknown>> = [
    () => controller.createHazardType({ name: 't' }, res, req),
    () => controller.findAllHazardTypes(res, req),
    () => controller.findOneHazardType('t-1', res, req),
    () => controller.updateHazardType('t-1', { name: 't' }, res, req),
    () => controller.deleteHazardType('t-1', res, req),
    () => controller.createHazard({} as any, res, req),
    () =>
      controller.exportHazards(
        res,
        req,
        {},
        { format: 'xlsx' } as any,
      ),
    () => controller.findAllHazards(res, req, { page: 1, perPage: 10 }, {}),
    () => controller.findOneHazard('h-1', res, req),
    () => controller.updateHazard('h-1', {} as any, res, req),
    () => controller.deleteHazard('h-1', res, req),
  ];

  it.each(calls.map((fn, index) => [index, fn] as const))(
    'executes handler #%i',
    async (_index, fn) => {
      await fn();
    },
  );
});