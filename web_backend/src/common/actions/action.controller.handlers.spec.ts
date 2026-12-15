import 'reflect-metadata';
import { ActionController } from './action.controller';

jest.mock('../../util/helper-util', () => ({
  formatResponse: jest.fn((_logger, promise) => promise),
}));

function mockRes() {
  return { status: jest.fn().mockReturnThis(), json: jest.fn() };
}

describe('ActionController handlers', () => {
  const actionService = new Proxy(
    {},
    { get: () => jest.fn().mockResolvedValue({ id: 'ok' }) },
  );
  const registry = { listTypes: () => ['nc', 'risk'] };
  const common = new Proxy(
    {},
    { get: () => jest.fn().mockResolvedValue({ id: 'ok' }) },
  );
  const changeRequests = new Proxy(
    {},
    { get: () => jest.fn().mockResolvedValue([]) },
  );
  const controller = new ActionController(
    actionService as any,
    registry as any,
    common as any,
    changeRequests as any,
  );
  const req = { user: { id: 'u1', teamIds: [1] } };
  const res = mockRes();

  const calls: Array<() => Promise<unknown>> = [
    () => controller.list({}, res, req),
    () => controller.listParentTypes(res),
    () => controller.getOne('a1', res, req),
    () =>
      controller.create(
        {
          parentType: 'nc',
          parentId: 'p1',
          description: 'd',
          assigneeUserId: 'a',
          verifierUserId: 'v',
        } as any,
        res,
        req,
      ),
    () => controller.update('a1', {}, res, req),
    () =>
      controller.updateStatus(
        'a1',
        { status: 'ready_for_verification' } as any,
        res,
        req,
      ),
    () =>
      controller.verify(
        'a1',
        {
          outcome: 'verified',
          verificationNote: '12345678901',
        } as any,
        res,
        req,
      ),
    () => controller.remove('a1', res, req),
  ];

  it.each(calls.map((fn, index) => [index, fn] as const))(
    'executes handler #%i',
    async (_index, fn) => {
      await fn();
    },
  );
});