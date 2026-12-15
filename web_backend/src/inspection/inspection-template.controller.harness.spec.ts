import type { Response } from 'express';
import { EquipmentTypesController } from './equipment-types.controller';
import { InspectionTemplateController } from './inspection-template.controller';
import { InspectionTemplateService } from './inspection-template.service';

function mockRes(): Response {
  const res = {
    statusCode: 200,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json() {
      return this;
    },
    send() {
      return this;
    },
  };
  return res as unknown as Response;
}

describe('Inspection controllers harness', () => {
  const templates = {
    list: jest.fn(async () => []),
    create: jest.fn(async () => ({ id: 't1' })),
    copyTemplate: jest.fn(async () => ({ id: 't2' })),
    startDraft: jest.fn(async () => ({ id: 'v1' })),
    updateDraftContent: jest.fn(async () => ({ id: 'v1' })),
    publishDraft: jest.fn(async () => ({ id: 't1' })),
    retirePublished: jest.fn(async () => ({ id: 't1' })),
    updateLinks: jest.fn(async () => ({ id: 't1' })),
    getVersion: jest.fn(async () => ({ id: 'v1' })),
    getDetail: jest.fn(async () => ({ id: 't1' })),
    updateHeader: jest.fn(async () => ({ id: 't1' })),
    deleteTemplate: jest.fn(async () => undefined),
    listEquipmentTypes: jest.fn(async () => []),
    createEquipmentType: jest.fn(async () => ({ id: 'e1' })),
    getEquipmentType: jest.fn(async () => ({ id: 'e1' })),
    updateEquipmentType: jest.fn(async () => ({ id: 'e1' })),
    deleteEquipmentType: jest.fn(async () => undefined),
  } as unknown as InspectionTemplateService;

  const templateCtrl = new InspectionTemplateController(templates);
  const equipmentCtrl = new EquipmentTypesController(templates);
  const req = { user: { id: 'u1' } };

  it('InspectionTemplateController invokes service on every route', async () => {
    const res = mockRes();
    await templateCtrl.list({}, req, res);
    await templateCtrl.create({ name: 'N', kind: 'general' } as never, req, res);
    await templateCtrl.copy('t1', req, res);
    await templateCtrl.startDraft('t1', req, res);
    await templateCtrl.updateDraft('t1', { sections: [] } as never, res);
    await templateCtrl.publish('t1', {}, req, res);
    await templateCtrl.retire('t1', res);
    await templateCtrl.updateLinks('t1', {} as never, res);
    await templateCtrl.getVersion('t1', 1, res);
    await templateCtrl.detail('t1', res);
    await templateCtrl.updateHeader('t1', {} as never, res);
    await templateCtrl.remove('t1', res);
    expect(templates.list).toHaveBeenCalled();
    expect(templates.deleteTemplate).toHaveBeenCalled();
  });

  it('EquipmentTypesController invokes service on every route', async () => {
    const res = mockRes();
    await equipmentCtrl.list(res);
    await equipmentCtrl.create({ name: 'Forklift' } as never, res);
    await equipmentCtrl.getOne('e1', res);
    await equipmentCtrl.update('e1', {} as never, res);
    await equipmentCtrl.remove('e1', res);
    expect(templates.listEquipmentTypes).toHaveBeenCalled();
    expect(templates.deleteEquipmentType).toHaveBeenCalled();
  });
});