import 'reflect-metadata';
import { ContractorsController } from './contractors.controller';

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

describe('ContractorsController handlers', () => {
  const service = new Proxy(
    {},
    {
      get: (target, prop) => {
        if (!(prop in target)) {
          (target as Record<string, unknown>)[prop as string] = jest
            .fn()
            .mockResolvedValue({ id: 'c1', name: 'Acme' });
        }
        return (target as Record<string, jest.Mock>)[prop as string];
      },
    },
  );
  const exportService = new Proxy(
    {},
    { get: () => jest.fn().mockResolvedValue(Buffer.from('xlsx')) },
  );
  const controller = new ContractorsController(service as any, exportService as any);
  const req = { user: { id: 'u1' }, headers: {} };
  const res = mockRes();

  const calls: Array<() => Promise<unknown>> = [
    () => controller.exportContractors(res, req, {}, { format: 'xlsx' } as any),
    () => controller.findAll(res, { page: 1, perPage: 10 }, {}),
    () =>
      controller.create(
        { name: 'Acme', ownerId: 'o1' },
        res,
        req,
      ),
    () => controller.findOne('c1', res),
    () =>
      controller.update('c1', { name: 'Acme', ownerId: 'o1' }, res),
    () => controller.remove('c1', res),
    () =>
      controller.createContact(
        'c1',
        { name: 'Pat', isPrimary: true },
        res,
      ),
    () =>
      controller.updateContact(
        'c1',
        'cc1',
        { name: 'Pat', isPrimary: true },
        res,
      ),
    () => controller.removeContact('c1', 'cc1', res),
    () => controller.setSites('c1', { siteIds: ['s1'] }, res),
    () => controller.uploadCertificate('c1', 'wsib', undefined, res),
  ];

  it.each(calls.map((fn, index) => [index, fn] as const))(
    'executes handler #%i',
    async (_index, fn) => {
      await fn();
    },
  );
});