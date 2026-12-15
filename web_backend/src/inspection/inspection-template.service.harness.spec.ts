import { DataSource } from 'typeorm';
import { InspectionItemAnswerType } from './entities/inspection-template-item.entity';
import { InspectionTemplateVersionStatus } from './entities/inspection-template-version.entity';
import { InspectionTemplateService } from './inspection-template.service';
import { LegalLinkRegistry } from '../legal/legal-link.registry';

function buildService(partial: Record<string, unknown> = {}) {
  const legalLinkRegistry = new LegalLinkRegistry();
  const teamRepository = { find: jest.fn(async () => [{ id: 1 }]) };
  return new InspectionTemplateService(
    partial.templateRepository as never,
    partial.versionRepository as never,
    partial.sectionRepository as never,
    partial.itemRepository as never,
    partial.templateSiteRepository as never,
    partial.templateEquipmentRepository as never,
    partial.templateClauseRepository as never,
    partial.equipmentTypeRepository as never,
    partial.hazardTypeRepository as never,
    partial.clauseRepository as never,
    partial.legalLinkRepository as never,
    teamRepository as never,
    partial.sitesService as never,
    partial.dataSource as never,
    legalLinkRegistry,
  );
}

describe('InspectionTemplateService harness', () => {
  it('updateDraftContent replaces sections in a transaction', async () => {
    const draft = {
      id: 'draft-1',
      templateId: 'tpl-1',
      status: InspectionTemplateVersionStatus.DRAFT,
    };
    const templateRepository = {
      findOne: jest.fn(async () => ({ id: 'tpl-1', deleted: false })),
    };
    const versionRepository = {
      findOne: jest.fn(async () => draft),
    };
    const hazardTypeRepository = {
      find: jest.fn(async () => [{ id: 'h1' }]),
    };
    const manager = {
      delete: jest.fn(),
      save: jest.fn(async (row: unknown) => row),
      create: jest.fn((_cls, row: unknown) => row),
    };
    const dataSource = {
      transaction: jest.fn(async (fn: (m: typeof manager) => Promise<void>) => fn(manager)),
    } as unknown as DataSource;
    const service = buildService({
      templateRepository,
      versionRepository,
      hazardTypeRepository,
      dataSource,
    });
    jest.spyOn(service, 'loadVersionDetail').mockResolvedValue({
      id: 'draft-1',
      sections: [],
    } as never);

    await service.updateDraftContent('tpl-1', {
      sections: [
        {
          title: 'S',
          sortOrder: 0,
          items: [
            {
              prompt: 'P',
              sortOrder: 0,
              answerType: InspectionItemAnswerType.TEXT,
              hazardTypeId: 'h1',
            },
          ],
        },
      ],
    } as never);

    expect(manager.delete).toHaveBeenCalled();
    expect(manager.save).toHaveBeenCalled();
  });

  it('deleteTemplate soft-deletes when no inspections use it', async () => {
    const template = { id: 'tpl-1', deleted: false, updatedAt: 0 };
    const templateRepository = {
      findOne: jest.fn(async () => template),
      save: jest.fn(async (row: typeof template) => row),
    };
    const service = buildService({ templateRepository });
    jest.spyOn(service, 'countInspectionsUsingTemplate').mockResolvedValue(0);
    await service.deleteTemplate('tpl-1');
    expect(template.deleted).toBe(true);
    expect(templateRepository.save).toHaveBeenCalled();
  });

  it('getDetail maps template, versions, and links', async () => {
    const template = {
      id: 'tpl-1',
      name: 'T',
      description: null,
      kind: 'general',
      isStarter: false,
      seedKey: null,
      createdById: 'u1',
      createdAt: 1,
      updatedAt: 1,
      deleted: false,
    };
    const templateRepository = {
      findOne: jest.fn(async () => template),
    };
    const versionRepository = {
      find: jest.fn(async () => [
        {
          id: 'v1',
          templateId: 'tpl-1',
          versionNumber: 1,
          status: InspectionTemplateVersionStatus.PUBLISHED,
        },
      ]),
      findOne: jest.fn(async ({ where }: { where: { status: string } }) =>
        where.status === InspectionTemplateVersionStatus.PUBLISHED
          ? {
              id: 'v1',
              templateId: 'tpl-1',
              versionNumber: 1,
              status: InspectionTemplateVersionStatus.PUBLISHED,
            }
          : null,
      ),
    };
    const sectionRepository = {
      find: jest.fn(async () => [
        {
          id: 's1',
          title: 'S',
          description: null,
          sortOrder: 0,
          items: [
            {
              id: 'i1',
              prompt: 'P',
              guidance: 'G',
              answerType: InspectionItemAnswerType.TEXT,
              required: true,
              unit: null,
              minValue: null,
              maxValue: null,
              hazardTypeId: null,
              legalReference: null,
              sortOrder: 0,
              sourceItemId: null,
            },
          ],
        },
      ]),
    };
    const templateSiteRepository = {
      find: jest.fn(async () => [{ templateId: 'tpl-1', siteId: 's1', siteAreaId: null }]),
    };
    const templateEquipmentRepository = {
      find: jest.fn(async () => [{ templateId: 'tpl-1', equipmentTypeId: 'e1' }]),
    };
    const templateClauseRepository = {
      find: jest.fn(async () => [{ templateId: 'tpl-1', clauseId: 'c1' }]),
    };
    const service = buildService({
      templateRepository,
      versionRepository,
      sectionRepository,
      templateSiteRepository,
      templateEquipmentRepository,
      templateClauseRepository,
    });
    const detail = await service.getDetail('tpl-1');
    expect(detail.id).toBe('tpl-1');
    expect(detail.published?.sections[0].items[0].prompt).toBe('P');
    expect(detail.sites[0].siteId).toBe('s1');
    expect(detail.equipmentTypeIds).toEqual(['e1']);
    expect(detail.clauseIds).toEqual(['c1']);
  });

  it('listEquipmentTypes returns rows from repository', async () => {
    const equipmentTypeRepository = {
      find: jest.fn(async () => [{ id: 'e1', name: 'Ladder', deleted: false }]),
    };
    const service = buildService({ equipmentTypeRepository });
    const rows = await service.listEquipmentTypes();
    expect(rows).toHaveLength(1);
  });
});