import 'reflect-metadata';
import { OhsOpportunityController } from './ohs-opportunity.controller';
import { OhsOpportunityStatus } from './entities/ohs-opportunity.entity';

jest.mock('../util/helper-util', () => ({
  formatResponse: jest.fn((_logger, promise) => promise),
}));

function mockRes() {
  return { status: jest.fn().mockReturnThis(), json: jest.fn() };
}

describe('OhsOpportunityController handlers', () => {
  const service = new Proxy(
    {},
    {
      get: () => jest.fn().mockResolvedValue({ id: 'opp-1' }),
    },
  );
  const controller = new OhsOpportunityController(service as any);
  const req = { user: { id: 'u1', teamIds: [1] } };
  const res = mockRes();

  const calls: Array<() => Promise<unknown>> = [
    () => controller.findAll({ page: 1, perPage: 10 } as any, {}, req, res),
    () => controller.findOne('opp-1', req, res),
    () => controller.create({} as any, req, res),
    () => controller.update('opp-1', {} as any, req, res),
    () =>
      controller.updateStatus(
        'opp-1',
        { status: OhsOpportunityStatus.APPROVED },
        req,
        res,
      ),
    () => controller.remove('opp-1', req, res),
  ];

  it.each(calls.map((fn, index) => [index, fn] as const))(
    'executes handler #%i',
    async (_index, fn) => {
      await fn();
    },
  );
});