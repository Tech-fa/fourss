import 'reflect-metadata';
import { ContextController } from './context.controller';
import { ProfileController } from './profile.controller';
import { ScopeController } from './scope.controller';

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

describe('Organization controllers handlers', () => {
  const profileService = new Proxy(
    {},
    { get: () => jest.fn().mockResolvedValue({ id: 'profile' }) },
  );
  const scopeService = new Proxy(
    {},
    { get: () => jest.fn().mockResolvedValue({ id: 'scope' }) },
  );
  const contextService = new Proxy(
    {},
    { get: () => jest.fn().mockResolvedValue({ data: [] }) },
  );
  const contextExportService = new Proxy(
    {},
    { get: () => jest.fn().mockResolvedValue(Buffer.from('xlsx')) },
  );

  const profileController = new ProfileController(profileService as any);
  const scopeController = new ScopeController(scopeService as any);
  const contextController = new ContextController(
    contextService as any,
    contextExportService as any,
  );

  const req = {
    user: { id: 'u1', teamIds: [1] },
    params: { id: 'x-1' },
    query: { format: 'xlsx' },
    headers: {},
  };
  const res = mockRes();

  const calls: Array<() => Promise<unknown>> = [
    () => profileController.getProfile(res, req),
    () => profileController.updateProfile({ legalName: 'A' } as any, res, req),
    () => scopeController.getScope(res, req),
    () =>
      scopeController.updateScope(
        { statement: 's', activities: 'a', siteIds: [] } as any,
        res,
        req,
      ),
    () => contextController.listIssues(res, req, { page: 1, perPage: 10 }, {}),
    () => contextController.getIssue('x-1', res, req),
    () => contextController.createIssue({} as any, res, req),
    () => contextController.updateIssue('x-1', {} as any, res, req),
    () => contextController.deleteIssue('x-1', res, req),
    () => contextController.exportIssues(res, req as any, {}, { format: 'xlsx' } as any),
    () =>
      contextController.listInterestedParties(
        res,
        req,
        { page: 1, perPage: 10 },
        {},
      ),
    () => contextController.getInterestedParty('x-1', res, req),
    () => contextController.createInterestedParty({} as any, res, req),
    () => contextController.updateInterestedParty('x-1', {} as any, res, req),
    () => contextController.deleteInterestedParty('x-1', res, req),
    () =>
      contextController.exportInterestedParties(
        res,
        req as any,
        {},
        { format: 'xlsx' } as any,
      ),
  ];

  it.each(calls.map((fn, index) => [index, fn] as const))(
    'executes handler #%i',
    async (_index, fn) => {
      await fn();
    },
  );
});