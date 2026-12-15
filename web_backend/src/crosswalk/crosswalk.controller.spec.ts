import { CrosswalkController } from './crosswalk.controller';

jest.mock('../util/helper-util', () => ({
  formatResponse: jest.fn((_res, data) => data),
}));

jest.mock('../export/export-response', () => ({
  exportResponse: jest.fn(),
  exportFilename: jest.fn(() => 'file.xlsx'),
}));

function mockRes() {
  return { status: jest.fn().mockReturnThis(), json: jest.fn(), setHeader: jest.fn(), send: jest.fn() };
}

describe('CrosswalkController handlers', () => {
  const crosswalkService = {
    listForVersions: jest.fn().mockResolvedValue([]),
    create: jest.fn().mockResolvedValue({ id: 'x' }),
    update: jest.fn().mockResolvedValue({ id: 'x' }),
    remove: jest.fn().mockResolvedValue(undefined),
    importCsv: jest.fn().mockResolvedValue({ created: [], skipped: [] }),
  };
  const transitionService = {
    buildReport: jest.fn().mockResolvedValue({ rows: [] }),
    exportReportXlsx: jest.fn().mockResolvedValue(Buffer.from('x')),
    createPlan: jest.fn().mockResolvedValue({ id: 't1' }),
    getTransition: jest.fn().mockResolvedValue({ id: 't1' }),
    remapItem: jest.fn().mockResolvedValue({ id: 'i1' }),
    dismissItem: jest.fn().mockResolvedValue({ id: 'i1' }),
    bulkRemap: jest.fn().mockResolvedValue({ remapped: 1 }),
  };
  const corEquivalencyService = {
    overview: jest.fn().mockResolvedValue({ slots: [] }),
    create: jest.fn().mockResolvedValue({ id: 'd1' }),
    update: jest.fn().mockResolvedValue({ id: 'd1' }),
    remove: jest.fn().mockResolvedValue(undefined),
  };
  const controller = new CrosswalkController(
    crosswalkService as never,
    transitionService as never,
    corEquivalencyService as never,
  );

  it('invokes service methods for each route', async () => {
    const req = { user: { id: 'u1' }, headers: { 'x-locale': 'en' } };
    await controller.listCrosswalks(mockRes() as never, {
      sourceVersionId: 'a',
      targetVersionId: 'b',
    });
    await controller.createCrosswalk(mockRes() as never, req as never, {
      sourceClauseId: 'a',
      targetClauseId: 'b',
      relation: 'related',
    } as never);
    await controller.updateCrosswalk(mockRes() as never, 'id', { relation: 'partial' } as never);
    await controller.deleteCrosswalk(mockRes() as never, 'id');
    await controller.importCrosswalks(
      mockRes() as never,
      req as never,
      { buffer: Buffer.from('a') } as never,
      { sourceVersionId: 'a', targetVersionId: 'b' },
    );
    await controller.transitionReport(mockRes() as never, 'to', { fromVersionId: 'from' });
    await controller.transitionExport(
      mockRes() as never,
      req as never,
      'to',
      { fromVersionId: 'from' },
      { format: 'xlsx' },
    );
    await controller.createTransition(mockRes() as never, req as never, {
      fromVersionId: 'f',
      toVersionId: 't',
    });
    await controller.getTransition(mockRes() as never, 't1');
    await controller.remapItem(
      mockRes() as never,
      req as never,
      't1',
      'i1',
      { newClauseId: 'c1' },
    );
    await controller.dismissItem(
      mockRes() as never,
      req as never,
      't1',
      'i1',
      { note: 'ok' },
    );
    await controller.bulkRemap(mockRes() as never, req as never, 't1');
    await controller.corEquivalency(mockRes() as never);
    await controller.createCorDocument(mockRes() as never, req as never, {
      kind: 'iso_certificate',
      documentId: 'd',
    } as never);
    await controller.updateCorDocument(mockRes() as never, 'id', {} as never);
    await controller.deleteCorDocument(mockRes() as never, 'id');
    expect(crosswalkService.listForVersions).toHaveBeenCalled();
    expect(transitionService.bulkRemap).toHaveBeenCalled();
    expect(corEquivalencyService.overview).toHaveBeenCalled();
  });
});