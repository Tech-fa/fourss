import { BadRequestException } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { LegalLinkRegistry } from '../legal/legal-link.registry';
import { LEGAL_LINK_INSPECTION_TEMPLATE_ITEM } from './inspection.constants';
import { InspectionItemAnswerType } from './entities/inspection-template-item.entity';
import {
  InspectionTemplateVersion,
  InspectionTemplateVersionStatus,
} from './entities/inspection-template-version.entity';
import { InspectionTemplateService } from './inspection-template.service';

function buildService(partial: Record<string, unknown> = {}) {
  const legalLinkRegistry = new LegalLinkRegistry();
  const teamRepository = {
    find: jest.fn(async () => [{ id: 1 }, { id: 2 }]),
  };
  const service = new InspectionTemplateService(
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
  return { service, legalLinkRegistry };
}

describe('InspectionTemplateService validations (AC-4)', () => {
  it('stores and reads valid draft content identically', () => {
    const { service } = buildService({});
    const sections = [
      {
        sortOrder: 0,
        title: 'Mixed',
        items: [
          {
            sortOrder: 0,
            prompt: 'OK',
            guidance: 'g',
            answerType: InspectionItemAnswerType.OK_DEFICIENT_NA,
            required: true,
          },
          {
            sortOrder: 1,
            prompt: 'Num',
            guidance: 'g',
            answerType: InspectionItemAnswerType.NUMBER,
            required: false,
            minValue: 18,
            maxValue: 26,
          },
          {
            sortOrder: 2,
            prompt: 'Text',
            answerType: InspectionItemAnswerType.TEXT,
            required: true,
          },
          {
            sortOrder: 3,
            prompt: 'Photo',
            answerType: InspectionItemAnswerType.PHOTO,
            required: true,
          },
          {
            sortOrder: 4,
            prompt: 'Sig',
            answerType: InspectionItemAnswerType.SIGNATURE,
            required: true,
          },
        ],
      },
    ];
    expect(() => service.validateDraftContent(sections as never)).not.toThrow();
  });

  it('refuses invalid draft content with distinct codes', () => {
    const { service } = buildService({});
    const cases: Array<{ label: string; code: string; sections: unknown[] }> = [
      {
        label: 'min>max',
        code: 'INSPECTION_008',
        sections: [
          {
            sortOrder: 0,
            items: [
              {
                sortOrder: 0,
                answerType: InspectionItemAnswerType.NUMBER,
                minValue: 26,
                maxValue: 18,
              },
            ],
          },
        ],
      },
      {
        label: 'signature min',
        code: 'INSPECTION_009',
        sections: [
          {
            sortOrder: 0,
            items: [
              {
                sortOrder: 0,
                answerType: InspectionItemAnswerType.SIGNATURE,
                minValue: 1,
              },
            ],
          },
        ],
      },
      {
        label: 'section gap',
        code: 'INSPECTION_010',
        sections: [
          { sortOrder: 0, items: [{ sortOrder: 0, answerType: InspectionItemAnswerType.TEXT }] },
          { sortOrder: 2, items: [{ sortOrder: 0, answerType: InspectionItemAnswerType.TEXT }] },
        ],
      },
      {
        label: 'item gap',
        code: 'INSPECTION_011',
        sections: [
          {
            sortOrder: 0,
            items: [
              { sortOrder: 0, answerType: InspectionItemAnswerType.TEXT },
              { sortOrder: 2, answerType: InspectionItemAnswerType.TEXT },
            ],
          },
        ],
      },
    ];
    for (const c of cases) {
      try {
        service.validateDraftContent(c.sections as never);
        throw new Error(`expected throw for ${c.label}`);
      } catch (err) {
        expect(err).toBeInstanceOf(BadRequestException);
        expect((err as BadRequestException).getResponse()).toMatchObject({
          key: c.code,
        });
      }
    }
  });
});

describe('InspectionTemplateService publish (AC-2)', () => {
  it('retires previous published version when publishing draft', async () => {
    const draft: InspectionTemplateVersion = {
      id: 'draft-2',
      templateId: 'tpl-1',
      versionNumber: 2,
      status: InspectionTemplateVersionStatus.DRAFT,
      changeNote: null,
      publishedAt: null,
      publishedById: null,
      createdById: 'u1',
      createdAt: 1,
      updatedAt: 1,
    };
    const published: InspectionTemplateVersion = {
      id: 'pub-1',
      templateId: 'tpl-1',
      versionNumber: 1,
      status: InspectionTemplateVersionStatus.PUBLISHED,
      changeNote: null,
      publishedAt: 1,
      publishedById: 'u1',
      createdById: 'u1',
      createdAt: 1,
      updatedAt: 1,
    };
    const saved: InspectionTemplateVersion[] = [];
    const manager = {
      findOne: jest.fn(async (_cls, where: { where: { status: string } }) => {
        if (where.where.status === InspectionTemplateVersionStatus.PUBLISHED) {
          return { ...published };
        }
        return null;
      }),
      save: jest.fn(async (row: InspectionTemplateVersion) => {
        saved.push({ ...row });
        return row;
      }),
      update: jest.fn(),
    };
    const dataSource = {
      transaction: jest.fn(async (fn: (m: EntityManager) => Promise<void>) =>
        fn(manager as unknown as EntityManager),
      ),
    };
    const templateRepository = {
      findOne: jest.fn(async () => ({
        id: 'tpl-1',
        deleted: false,
      })),
      update: jest.fn(),
    };
    const versionRepository = {
      findOne: jest.fn(async () => ({ ...draft })),
    };
    const sectionRepository = {
      find: jest.fn(async () => [
        { items: [{ id: 'item-1' }] },
      ]),
    };
    const templateSiteRepository = { find: jest.fn(async () => []) };
    const templateEquipmentRepository = { find: jest.fn(async () => []) };
    const templateClauseRepository = { find: jest.fn(async () => []) };
    const versionFind = jest.fn(async () => [
      { ...published, status: InspectionTemplateVersionStatus.RETIRED },
      {
        ...draft,
        status: InspectionTemplateVersionStatus.PUBLISHED,
        versionNumber: 2,
      },
    ]);
    const versionRepositoryFull = {
      findOne: versionRepository.findOne,
      find: versionFind,
    };
    const { service } = buildService({
      templateRepository,
      versionRepository: versionRepositoryFull,
      sectionRepository,
      templateSiteRepository,
      templateEquipmentRepository,
      templateClauseRepository,
      dataSource,
    });
    jest.spyOn(service, 'getDetail').mockResolvedValue({} as never);

    await service.publishDraft('tpl-1', {}, { id: 'u1' } as never);
    expect(saved.some((v) => v.id === 'pub-1' && v.status === 'retired')).toBe(
      true,
    );
    expect(
      saved.some((v) => v.id === 'draft-2' && v.status === 'published'),
    ).toBe(true);
  });

  it('refuses editing a non-draft version', async () => {
    const versionRepository = {
      findOne: jest.fn(async () => ({
        templateId: 'tpl-1',
        versionNumber: 1,
        status: InspectionTemplateVersionStatus.RETIRED,
      })),
    };
    const { service } = buildService({ versionRepository });
    await expect(service.refuseNonDraftUpdate('tpl-1', 1)).rejects.toMatchObject({
      response: { key: 'INSPECTION_005' },
    });
  });
});

describe('InspectionTemplateService draft rules (AC-3)', () => {
  it('deep-copies published sections when starting a draft', async () => {
    const publishedSection = {
      id: 'sec-1',
      title: 'A',
      description: null,
      sortOrder: 0,
      items: [
        {
          id: 'item-1',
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
        },
      ],
    };
    const templateRepository = {
      findOne: jest.fn(async () => ({ id: 'tpl-1', deleted: false })),
    };
    const versionRepository = {
      findOne: jest
        .fn()
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({
          id: 'pub-1',
          templateId: 'tpl-1',
          versionNumber: 1,
          status: InspectionTemplateVersionStatus.PUBLISHED,
        })
        .mockResolvedValueOnce({
          id: 'draft-new',
          templateId: 'tpl-1',
          versionNumber: 2,
          status: InspectionTemplateVersionStatus.DRAFT,
        }),
      maximum: jest.fn(async () => 1),
      findOneOrFail: jest.fn(async () => ({
        id: 'draft-new',
        templateId: 'tpl-1',
        versionNumber: 2,
        status: InspectionTemplateVersionStatus.DRAFT,
      })),
    };
    const sectionRepository = {
      find: jest.fn(async () => [{ ...publishedSection }]),
    };
    const saves: unknown[] = [];
    const manager = {
      save: jest.fn(async (row: unknown) => {
        saves.push(row);
        return row;
      }),
      create: jest.fn((_cls, row: unknown) => row),
    };
    const dataSource = {
      transaction: jest.fn(async (fn: (m: EntityManager) => Promise<void>) =>
        fn(manager as unknown as EntityManager),
      ),
    };
    const { service } = buildService({
      templateRepository,
      versionRepository,
      sectionRepository,
      dataSource,
      legalLinkRepository: { find: jest.fn(async () => []) },
    });
    jest.spyOn(service, 'loadVersionDetail').mockResolvedValue({
      id: 'draft-new',
      versionNumber: 2,
      status: InspectionTemplateVersionStatus.DRAFT,
      sections: [],
    } as never);

    await service.startDraft('tpl-1', { id: 'u1' } as never);
    expect(saves.length).toBeGreaterThanOrEqual(3);
    const itemSave = saves.find(
      (row) =>
        typeof row === 'object' &&
        row !== null &&
        'sourceItemId' in row &&
        (row as { sourceItemId: string }).sourceItemId === 'item-1',
    );
    expect(itemSave).toBeTruthy();
  });

  it('refuses a second draft', async () => {
    const templateRepository = {
      findOne: jest.fn(async () => ({ id: 'tpl-1', deleted: false })),
    };
    const versionRepository = {
      findOne: jest
        .fn()
        .mockResolvedValueOnce({
          status: InspectionTemplateVersionStatus.DRAFT,
        }),
    };
    const { service } = buildService({ templateRepository, versionRepository });
    await expect(
      service.startDraft('tpl-1', { id: 'u1' } as never),
    ).rejects.toMatchObject({ response: { key: 'INSPECTION_003' } });
  });
});

describe('InspectionTemplateService list filters (AC-5)', () => {
  it('builds site and equipment filters', async () => {
    const qb = {
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      getMany: jest.fn(async () => [
        { id: 'a', name: 'A', kind: 'general', isStarter: true, seedKey: 'x', updatedAt: 1 },
      ]),
    };
    const templateRepository = {
      createQueryBuilder: jest.fn(() => qb),
    };
    const versionRepository = {
      find: jest.fn(async () => []),
    };
    const { service } = buildService({ templateRepository, versionRepository });
    await service.list({} as never, {
      site: 'site-1',
      equipmentType: 'eq-1',
    });
    expect(qb.andWhere).toHaveBeenCalledWith(
      expect.stringContaining('inspection_template_sites'),
      expect.objectContaining({ siteId: 'site-1' }),
    );
    expect(qb.andWhere).toHaveBeenCalledWith(
      expect.stringContaining('inspection_template_equipment_types'),
      expect.objectContaining({ equipmentTypeId: 'eq-1' }),
    );
  });
});

describe('InspectionTemplateService legal links (AC-10)', () => {
  it('registers inspection_template_item link type', async () => {
    const itemRepository = {
      findOne: jest.fn(async () => ({
        id: 'item-1',
        prompt: 'Check guard',
        section: {
          version: { templateId: 'tpl-1', template: { name: 'Ladders', deleted: false } },
        },
      })),
    };
    const { service, legalLinkRegistry } = buildService({ itemRepository });
    await service.onModuleInit();
    const def = legalLinkRegistry.require(LEGAL_LINK_INSPECTION_TEMPLATE_ITEM);
    expect(await def.teamOf('item-1')).toEqual([1, 2]);
    expect(await def.title('item-1')).toBe('Ladders: Check guard');
    expect(await def.link('item-1')).toContain('/check/inspections/templates/tpl-1/builder');
  });

  it('refuses linking deleted items', async () => {
    const itemRepository = { findOne: jest.fn(async () => null) };
    const { service } = buildService({ itemRepository });
    await expect(service.assertItemLinkable('missing')).rejects.toMatchObject({
      response: { key: 'INSPECTION_021' },
    });
  });
});