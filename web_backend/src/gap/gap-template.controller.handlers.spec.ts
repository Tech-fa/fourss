import 'reflect-metadata';
import { GapTemplateController } from './gap-template.controller';
import { GapTemplateStatus } from './entities/gap-template.entity';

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

describe('GapTemplateController handlers', () => {
  const templateService = new Proxy(
    {},
    {
      get: (_t, prop) => {
        if (
          prop === 'deleteScale' ||
          prop === 'deleteTemplate' ||
          prop === 'deleteQuestion'
        ) {
          return jest.fn().mockResolvedValue(undefined);
        }
        return jest.fn().mockResolvedValue({ id: String(prop) });
      },
    },
  );

  const controller = new GapTemplateController(templateService as never);
  const req = { user: { id: 'u1', teamIds: [1] } };
  const res = mockRes();

  const handlers: Array<() => Promise<unknown>> = [
    () => controller.listScales(res),
    () => controller.getScale(res, 's1'),
    () => controller.createScale(res, req, {} as never),
    () => controller.updateScale(res, 's1', {} as never),
    () => controller.deleteScale(res, 's1'),
    () => controller.listTemplates(res),
    () => controller.getTemplate(res, 't1'),
    () => controller.createTemplate(res, req, {} as never),
    () => controller.updateTemplate(res, 't1', {} as never),
    () => controller.deleteTemplate(res, 't1'),
    () => controller.copyTemplate(res, 't1', req),
    () =>
      controller.setStatus(res, 't1', {
        status: GapTemplateStatus.PUBLISHED,
      } as never),
    () => controller.listQuestions(res, 't1'),
    () => controller.createQuestion(res, 't1', {} as never),
    () => controller.updateQuestion(res, 't1', 'q1', {} as never),
    () => controller.deleteQuestion(res, 't1', 'q1'),
  ];

  it.each(handlers.map((h, i) => [i, h]))('handler %i resolves', async (_i, handler) => {
    await expect(handler()).resolves.toBeDefined();
  });
});