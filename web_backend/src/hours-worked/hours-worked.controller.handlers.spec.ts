import 'reflect-metadata';
import { HoursWorkedController } from './hours-worked.controller';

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

describe('HoursWorkedController handlers', () => {
  const service = new Proxy(
    {},
    {
      get: () =>
        jest.fn().mockResolvedValue({
          data: [],
          totalCount: 0,
          overall: { employeeHours: 0, contractorHours: 0, totalHours: 0 },
        }),
    },
  );
  const exportService = new Proxy(
    {},
    { get: () => jest.fn().mockResolvedValue(Buffer.from('xlsx')) },
  );
  const controller = new HoursWorkedController(service as any, exportService as any);
  const req = {
    user: { id: 'u1' },
    params: { id: 'hw-1' },
    query: { from: '2026-01', to: '2026-12' },
    headers: {},
  };
  const res = mockRes();

  const calls: Array<() => Promise<unknown>> = [
    () =>
      controller.exportHoursWorked(
        res,
        req,
        { from: '2026-01', to: '2026-12' },
        { format: 'xlsx' } as any,
      ),
    () => controller.summary(res, req, { from: '2026-01', to: '2026-12' }),
    () =>
      controller.findAll(res, req, { page: 1, perPage: 10 }, {
        from: '2026-01',
        to: '2026-12',
      }),
    () =>
      controller.create(
        {
          siteId: 's1',
          period: '2026-01',
          employeeHours: 1,
          contractorHours: 0,
        },
        res,
        req,
      ),
    () =>
      controller.update(
        'hw-1',
        { employeeHours: 2, contractorHours: 0 },
        res,
        req,
      ),
    () => controller.remove('hw-1', res, req),
  ];

  it.each(calls.map((fn, index) => [index, fn] as const))(
    'executes handler #%i',
    async (_index, fn) => {
      await fn();
    },
  );
});