import 'reflect-metadata';
import { OhsMeetingsController } from './ohs-meetings.controller';
import { SignatureMethod } from '../signatures/signature.entity';

jest.mock('../util/helper-util', () => ({
  formatResponse: jest.fn((_logger, promise) => promise),
}));

function mockRes() {
  return { status: jest.fn().mockReturnThis(), json: jest.fn() };
}

describe('OhsMeetingsController handlers', () => {
  const service = new Proxy(
    {},
    {
      get: () => jest.fn().mockResolvedValue({ id: 'meet-1' }),
    },
  );
  const controller = new OhsMeetingsController(service as any);
  const req = {
    user: { id: 'u1', teamIds: [1] },
    ip: '127.0.0.1',
    headers: { 'user-agent': 'jest' },
  };
  const res = mockRes();

  const calls: Array<() => Promise<unknown>> = [
    () => controller.findAll({ page: 1, perPage: 10 } as any, {}, req, res),
    () => controller.annualStatus({}, req, res),
    () => controller.create({} as any, req, res),
    () => controller.findOne('meet-1', req, res),
    () => controller.update('meet-1', {} as any, req, res),
    () => controller.remove('meet-1', req, res),
    () => controller.replaceAgenda('meet-1', { items: [] } as any, req, res),
    () => controller.bulkInvite('meet-1', { mode: 'all' } as any, req, res),
    () =>
      controller.addExternal(
        'meet-1',
        { externalName: 'Guest' } as any,
        req,
        res,
      ),
    () =>
      controller.updateAttendee(
        'meet-1',
        'att-1',
        { attended: true } as any,
        req,
        res,
      ),
    () =>
      controller.signIn(
        'meet-1',
        { method: SignatureMethod.TYPED, typedName: 'Me' } as any,
        req as any,
        res,
      ),
    () => controller.createInput('meet-1', { input: 'Q' } as any, req, res),
    () =>
      controller.updateInput(
        'meet-1',
        'in-1',
        { response: 'A' } as any,
        req,
        res,
      ),
    () => controller.markHeld('meet-1', req, res),
    () =>
      controller.approve(
        'meet-1',
        { method: SignatureMethod.TYPED, typedName: 'Boss' } as any,
        req as any,
        res,
      ),
  ];

  it.each(calls.map((fn, index) => [index, fn] as const))(
    'executes handler #%i',
    async (_index, fn) => {
      await fn();
    },
  );
});