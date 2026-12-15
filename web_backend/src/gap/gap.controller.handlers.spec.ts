import 'reflect-metadata';
import { GapController } from './gap.controller';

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

describe('GapController handlers', () => {
  const gapService = new Proxy(
    {},
    {
      get: (_t, prop) => {
        if (prop === 'deleteAssessment' || prop === 'deleteEvidence') {
          return jest.fn().mockResolvedValue(undefined);
        }
        if (prop === 'addEvidence' || prop === 'setInterviewees') {
          return jest.fn().mockResolvedValue(undefined);
        }
        return jest.fn().mockResolvedValue({ id: String(prop) });
      },
    },
  );

  const controller = new GapController(gapService as never);
  const req = { user: { id: 'u1', teamIds: [1] } };
  const res = mockRes();

  const handlers: Array<() => Promise<unknown>> = [
    () => controller.list(res, req, {} as never),
    () => controller.create(res, req, {} as never),
    () => controller.getOne(res, req, 'a1'),
    () => controller.update(res, req, 'a1', {} as never),
    () => controller.remove(res, req, 'a1'),
    () => controller.complete(res, req, 'a1'),
    () => controller.listItems(res, req, 'a1', {} as never),
    () => controller.updateItem(res, req, 'item-1', {} as never),
    () => controller.addEvidence(res, req, 'item-1', {} as never, undefined),
    () => controller.deleteEvidence(res, req, 'ev-1'),
    () => controller.setInterviewees(res, req, 'item-1', { interviewees: [] } as never),
  ];

  it.each(handlers.map((h, i) => [i, h]))('handler %i resolves', async (_i, handler) => {
    await expect(handler()).resolves.toBeDefined();
  });
});