import {
  BadRequestException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { UserRequest } from '../permissions/dto';
import { SitesService } from '../sites/sites.service';
import { Clause } from '../standards/entities/clause.entity';
import { HazardType } from '../hazard/entities/hazard-type.entity';
import { LegalLinkRegistry } from '../legal/legal-link.registry';
import { LegalRequirementLink } from '../legal/entities/legal-requirement-link.entity';
import { Team } from '../teams/team.entity';
import { inspectionTemplatesPermission } from '../permissions/permissions';
import { LEGAL_LINK_INSPECTION_TEMPLATE_ITEM } from './inspection.constants';
import {
  countDraftItems,
  validateDraftSections,
} from './inspection-validation';
import { inspectionHttpError } from './inspection.errors';
import {
  CreateEquipmentTypeDto,
  CreateInspectionTemplateDto,
  DraftSectionDto,
  EquipmentTypeResponseDto,
  InspectionItemResponseDto,
  InspectionSectionResponseDto,
  InspectionTemplateDetailDto,
  InspectionTemplateListItemDto,
  InspectionTemplateListQueryDto,
  InspectionVersionDetailDto,
  InspectionVersionSummaryDto,
  PublishDraftDto,
  UpdateDraftContentDto,
  UpdateEquipmentTypeDto,
  UpdateInspectionTemplateDto,
  UpdateTemplateLinksDto,
} from './dtos';
import { EquipmentType } from './entities/equipment-type.entity';
import { InspectionTemplate } from './entities/inspection-template.entity';
import { InspectionTemplateClause } from './entities/inspection-template-clause.entity';
import { InspectionTemplateEquipmentType } from './entities/inspection-template-equipment-type.entity';
import {
  InspectionItemAnswerType,
  InspectionTemplateItem,
} from './entities/inspection-template-item.entity';
import { InspectionTemplateSection } from './entities/inspection-template-section.entity';
import { InspectionTemplateSite } from './entities/inspection-template-site.entity';
import {
  InspectionTemplateVersion,
  InspectionTemplateVersionStatus,
} from './entities/inspection-template-version.entity';

@Injectable()
export class InspectionTemplateService implements OnModuleInit {
  constructor(
    @InjectRepository(InspectionTemplate)
    private readonly templateRepository: Repository<InspectionTemplate>,
    @InjectRepository(InspectionTemplateVersion)
    private readonly versionRepository: Repository<InspectionTemplateVersion>,
    @InjectRepository(InspectionTemplateSection)
    private readonly sectionRepository: Repository<InspectionTemplateSection>,
    @InjectRepository(InspectionTemplateItem)
    private readonly itemRepository: Repository<InspectionTemplateItem>,
    @InjectRepository(InspectionTemplateSite)
    private readonly templateSiteRepository: Repository<InspectionTemplateSite>,
    @InjectRepository(InspectionTemplateEquipmentType)
    private readonly templateEquipmentRepository: Repository<InspectionTemplateEquipmentType>,
    @InjectRepository(InspectionTemplateClause)
    private readonly templateClauseRepository: Repository<InspectionTemplateClause>,
    @InjectRepository(EquipmentType)
    private readonly equipmentTypeRepository: Repository<EquipmentType>,
    @InjectRepository(HazardType)
    private readonly hazardTypeRepository: Repository<HazardType>,
    @InjectRepository(Clause)
    private readonly clauseRepository: Repository<Clause>,
    @InjectRepository(LegalRequirementLink)
    private readonly legalLinkRepository: Repository<LegalRequirementLink>,
    @InjectRepository(Team)
    private readonly teamRepository: Repository<Team>,
    private readonly sitesService: SitesService,
    private readonly dataSource: DataSource,
    private readonly legalLinkRegistry: LegalLinkRegistry,
  ) {}

  async onModuleInit(): Promise<void> {
    this.legalLinkRegistry.register({
      type: LEGAL_LINK_INSPECTION_TEMPLATE_ITEM,
      permissionSubject: inspectionTemplatesPermission.subject,
      teamOf: async (recordId) => {
        const item = await this.itemRepository.findOne({
          where: { id: recordId },
          relations: ['section', 'section.version', 'section.version.template'],
        });
        const template = item?.section?.version?.template;
        if (!template || template.deleted) {
          return null;
        }
        const teams = await this.teamRepository.find({
          where: { deleted: false },
          select: ['id'],
        });
        return teams.map((t) => t.id);
      },
      title: async (recordId) => {
        const item = await this.itemRepository.findOne({
          where: { id: recordId },
          relations: ['section', 'section.version', 'section.version.template'],
        });
        const template = item?.section?.version?.template;
        if (!template || template.deleted || !item) {
          return null;
        }
        const prompt =
          item.prompt.length > 80 ? `${item.prompt.slice(0, 77)}…` : item.prompt;
        return `${template.name}: ${prompt}`;
      },
      link: (recordId) => {
        return this.itemRepository
          .findOne({
            where: { id: recordId },
            relations: ['section', 'section.version'],
          })
          .then((item) => {
            const templateId = item?.section?.version?.templateId;
            if (!templateId) {
              return '/check/inspections/templates';
            }
            return `/check/inspections/templates/${templateId}/builder?item=${recordId}`;
          });
      },
    });
  }

  /** Stub until WI-2064 wires inspections to template versions. */
  async countInspectionsUsingTemplate(_templateId: string): Promise<number> {
    return 0;
  }

  private now(): number {
    return Date.now();
  }

  private async getTemplateOrThrow(id: string): Promise<InspectionTemplate> {
    const template = await this.templateRepository.findOne({
      where: { id, deleted: false },
    });
    if (!template) {
      throw new NotFoundException(inspectionHttpError('INSPECTION_001'));
    }
    return template;
  }

  private mapItem(item: InspectionTemplateItem): InspectionItemResponseDto {
    return {
      id: item.id,
      prompt: item.prompt,
      guidance: item.guidance,
      answerType: item.answerType,
      required: item.required,
      unit: item.unit,
      minValue:
        item.minValue === null || item.minValue === undefined
          ? null
          : Number(item.minValue),
      maxValue:
        item.maxValue === null || item.maxValue === undefined
          ? null
          : Number(item.maxValue),
      hazardTypeId: item.hazardTypeId,
      legalReference: item.legalReference,
      sortOrder: item.sortOrder,
      sourceItemId: item.sourceItemId,
    };
  }

  private mapSections(
    sections: InspectionTemplateSection[],
  ): InspectionSectionResponseDto[] {
    return sections
      .slice()
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((section) => ({
        id: section.id,
        title: section.title,
        description: section.description,
        sortOrder: section.sortOrder,
        items: (section.items ?? [])
          .slice()
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((item) => this.mapItem(item)),
      }));
  }

  private async loadVersionDetail(
    version: InspectionTemplateVersion,
  ): Promise<InspectionVersionDetailDto> {
    const sections = await this.sectionRepository.find({
      where: { versionId: version.id },
      relations: ['items'],
      order: { sortOrder: 'ASC' },
    });
    return {
      id: version.id,
      versionNumber: version.versionNumber,
      status: version.status,
      changeNote: version.changeNote,
      publishedAt: version.publishedAt,
      publishedById: version.publishedById,
      createdAt: version.createdAt,
      updatedAt: version.updatedAt,
      sections: this.mapSections(sections),
    };
  }

  private versionSummary(
    version: InspectionTemplateVersion,
  ): InspectionVersionSummaryDto {
    return {
      id: version.id,
      versionNumber: version.versionNumber,
      status: version.status,
      changeNote: version.changeNote,
      publishedAt: version.publishedAt,
      publishedById: version.publishedById,
      createdAt: version.createdAt,
      updatedAt: version.updatedAt,
    };
  }

  async list(
    _user: UserRequest,
    query: InspectionTemplateListQueryDto,
  ): Promise<InspectionTemplateListItemDto[]> {
    const qb = this.templateRepository
      .createQueryBuilder('t')
      .where('t.deleted = :deleted', { deleted: false });

    if (query.search?.trim()) {
      qb.andWhere('(t.name LIKE :search OR t.description LIKE :search)', {
        search: `%${query.search.trim()}%`,
      });
    }
    if (query.kind) {
      qb.andWhere('t.kind = :kind', { kind: query.kind });
    }
    if (query.site) {
      qb.andWhere(
        `(
          NOT EXISTS (SELECT 1 FROM inspection_template_sites its WHERE its.template_id = t.id)
          OR EXISTS (
            SELECT 1 FROM inspection_template_sites its
            WHERE its.template_id = t.id AND its.site_id = :siteId
          )
        )`,
        { siteId: query.site },
      );
    }
    if (query.equipmentType) {
      qb.andWhere(
        `EXISTS (
          SELECT 1 FROM inspection_template_equipment_types iet
          WHERE iet.template_id = t.id AND iet.equipment_type_id = :equipmentTypeId
        )`,
        { equipmentTypeId: query.equipmentType },
      );
    }
    if (query.status) {
      qb.andWhere(
        `EXISTS (
          SELECT 1 FROM inspection_template_versions v
          WHERE v.template_id = t.id AND v.status = :versionStatus
        )`,
        { versionStatus: query.status },
      );
    }

    qb.orderBy('t.name', 'ASC');
    const templates = await qb.getMany();
    const result: InspectionTemplateListItemDto[] = [];
    for (const template of templates) {
      const versions = await this.versionRepository.find({
        where: { templateId: template.id },
        order: { versionNumber: 'DESC' },
      });
      const published = versions.find(
        (v) => v.status === InspectionTemplateVersionStatus.PUBLISHED,
      );
      const draft = versions.find(
        (v) => v.status === InspectionTemplateVersionStatus.DRAFT,
      );
      result.push({
        id: template.id,
        name: template.name,
        description: template.description,
        kind: template.kind,
        isStarter: template.isStarter,
        seedKey: template.seedKey,
        publishedStatus: published?.status ?? null,
        publishedVersionNumber: published?.versionNumber ?? null,
        draftVersionNumber: draft?.versionNumber ?? null,
        updatedAt: template.updatedAt,
      });
    }
    return result;
  }

  async getDetail(id: string): Promise<InspectionTemplateDetailDto> {
    const template = await this.getTemplateOrThrow(id);
    const versions = await this.versionRepository.find({
      where: { templateId: id },
      order: { versionNumber: 'ASC' },
    });
    const draftVersion = versions.find(
      (v) => v.status === InspectionTemplateVersionStatus.DRAFT,
    );
    const publishedVersion = versions.find(
      (v) => v.status === InspectionTemplateVersionStatus.PUBLISHED,
    );
    const siteLinks = await this.templateSiteRepository.find({
      where: { templateId: id },
    });
    const equipmentLinks = await this.templateEquipmentRepository.find({
      where: { templateId: id },
    });
    const clauseLinks = await this.templateClauseRepository.find({
      where: { templateId: id },
    });
    return {
      id: template.id,
      name: template.name,
      description: template.description,
      kind: template.kind,
      isStarter: template.isStarter,
      seedKey: template.seedKey,
      createdById: template.createdById,
      createdAt: template.createdAt,
      updatedAt: template.updatedAt,
      versions: versions.map((v) => this.versionSummary(v)),
      draft: draftVersion
        ? await this.loadVersionDetail(draftVersion)
        : null,
      published: publishedVersion
        ? await this.loadVersionDetail(publishedVersion)
        : null,
      sites: siteLinks.map((l) => ({
        siteId: l.siteId,
        siteAreaId: l.siteAreaId,
      })),
      equipmentTypeIds: equipmentLinks.map((l) => l.equipmentTypeId),
      clauseIds: clauseLinks.map((l) => l.clauseId),
    };
  }

  async create(
    dto: CreateInspectionTemplateDto,
    user: UserRequest,
  ): Promise<InspectionTemplateDetailDto> {
    const now = this.now();
    const templateId = uuidv4();
    const versionId = uuidv4();
    await this.dataSource.transaction(async (manager) => {
      await manager.save(
        manager.create(InspectionTemplate, {
          id: templateId,
          name: dto.name,
          description: dto.description ?? null,
          kind: dto.kind,
          isStarter: false,
          seedKey: null,
          createdById: user.id,
          createdAt: now,
          updatedAt: now,
          deleted: false,
        }),
      );
      await manager.save(
        manager.create(InspectionTemplateVersion, {
          id: versionId,
          templateId,
          versionNumber: 1,
          status: InspectionTemplateVersionStatus.DRAFT,
          changeNote: null,
          publishedAt: null,
          publishedById: null,
          createdById: user.id,
          createdAt: now,
          updatedAt: now,
        }),
      );
    });
    return this.getDetail(templateId);
  }

  async updateHeader(
    id: string,
    dto: UpdateInspectionTemplateDto,
  ): Promise<InspectionTemplateDetailDto> {
    const template = await this.getTemplateOrThrow(id);
    if (dto.name !== undefined) template.name = dto.name;
    if (dto.description !== undefined) template.description = dto.description;
    if (dto.kind !== undefined) template.kind = dto.kind;
    template.updatedAt = this.now();
    await this.templateRepository.save(template);
    return this.getDetail(id);
  }

  async deleteTemplate(id: string): Promise<void> {
    const template = await this.getTemplateOrThrow(id);
    const inUse = await this.countInspectionsUsingTemplate(id);
    if (inUse > 0) {
      throw new BadRequestException(inspectionHttpError('INSPECTION_012'));
    }
    template.deleted = true;
    template.updatedAt = this.now();
    await this.templateRepository.save(template);
  }

  private async findVersionByNumber(
    templateId: string,
    versionNumber: number,
  ): Promise<InspectionTemplateVersion> {
    const version = await this.versionRepository.findOne({
      where: { templateId, versionNumber },
    });
    if (!version) {
      throw new NotFoundException(inspectionHttpError('INSPECTION_002'));
    }
    return version;
  }

  async getVersion(
    templateId: string,
    versionNumber: number,
  ): Promise<InspectionVersionDetailDto> {
    await this.getTemplateOrThrow(templateId);
    const version = await this.findVersionByNumber(templateId, versionNumber);
    return this.loadVersionDetail(version);
  }

  async updateDraftContent(
    templateId: string,
    dto: UpdateDraftContentDto,
  ): Promise<InspectionVersionDetailDto> {
    await this.getTemplateOrThrow(templateId);
    const draft = await this.versionRepository.findOne({
      where: {
        templateId,
        status: InspectionTemplateVersionStatus.DRAFT,
      },
    });
    if (!draft) {
      throw new BadRequestException(inspectionHttpError('INSPECTION_006'));
    }
    validateDraftSections(dto.sections);
    await this.assertHazardTypes(dto.sections);
    const now = this.now();
    await this.dataSource.transaction(async (manager) => {
      await manager.delete(InspectionTemplateSection, { versionId: draft.id });
      for (const sectionDto of dto.sections) {
        const sectionId = sectionDto.id ?? uuidv4();
        await manager.save(
          manager.create(InspectionTemplateSection, {
            id: sectionId,
            versionId: draft.id,
            title: sectionDto.title,
            description: sectionDto.description ?? null,
            sortOrder: sectionDto.sortOrder,
          }),
        );
        for (const itemDto of sectionDto.items) {
          await manager.save(
            manager.create(InspectionTemplateItem, {
              id: itemDto.id ?? uuidv4(),
              sectionId,
              prompt: itemDto.prompt,
              guidance: itemDto.guidance ?? null,
              answerType: itemDto.answerType,
              required: itemDto.required ?? true,
              unit: itemDto.unit ?? null,
              minValue:
                itemDto.minValue === null || itemDto.minValue === undefined
                  ? null
                  : String(itemDto.minValue),
              maxValue:
                itemDto.maxValue === null || itemDto.maxValue === undefined
                  ? null
                  : String(itemDto.maxValue),
              hazardTypeId: itemDto.hazardTypeId ?? null,
              legalReference: itemDto.legalReference ?? null,
              sortOrder: itemDto.sortOrder,
              sourceItemId: null,
            }),
          );
        }
      }
      draft.updatedAt = now;
      await manager.save(draft);
    });
    return this.loadVersionDetail(draft);
  }

  private async assertHazardTypes(sections: DraftSectionDto[]): Promise<void> {
    const ids = sections
      .flatMap((s) => s.items.map((i) => i.hazardTypeId))
      .filter((id): id is string => !!id);
    if (!ids.length) return;
    const found = await this.hazardTypeRepository.find({
      where: { id: In(ids), deleted: false },
    });
    if (found.length !== new Set(ids).size) {
      throw new BadRequestException(inspectionHttpError('INSPECTION_016'));
    }
  }

  async startDraft(templateId: string, user: UserRequest): Promise<InspectionVersionDetailDto> {
    await this.getTemplateOrThrow(templateId);
    const existingDraft = await this.versionRepository.findOne({
      where: {
        templateId,
        status: InspectionTemplateVersionStatus.DRAFT,
      },
    });
    if (existingDraft) {
      throw new BadRequestException(inspectionHttpError('INSPECTION_003'));
    }
    const published = await this.versionRepository.findOne({
      where: {
        templateId,
        status: InspectionTemplateVersionStatus.PUBLISHED,
      },
    });
    if (!published) {
      throw new BadRequestException(inspectionHttpError('INSPECTION_004'));
    }
    const maxVersion = await this.versionRepository.maximum('versionNumber', {
      templateId,
    });
    const newVersionNumber = (maxVersion ?? 0) + 1;
    const now = this.now();
    const newVersionId = uuidv4();
    const publishedSections = await this.sectionRepository.find({
      where: { versionId: published.id },
      relations: ['items'],
      order: { sortOrder: 'ASC' },
    });
    const itemIdMap = new Map<string, string>();

    await this.dataSource.transaction(async (manager) => {
      await manager.save(
        manager.create(InspectionTemplateVersion, {
          id: newVersionId,
          templateId,
          versionNumber: newVersionNumber,
          status: InspectionTemplateVersionStatus.DRAFT,
          changeNote: null,
          publishedAt: null,
          publishedById: null,
          createdById: user.id,
          createdAt: now,
          updatedAt: now,
        }),
      );
      for (const section of publishedSections) {
        const newSectionId = uuidv4();
        await manager.save(
          manager.create(InspectionTemplateSection, {
            id: newSectionId,
            versionId: newVersionId,
            title: section.title,
            description: section.description,
            sortOrder: section.sortOrder,
          }),
        );
        for (const item of section.items ?? []) {
          const newItemId = uuidv4();
          itemIdMap.set(item.id, newItemId);
          await manager.save(
            manager.create(InspectionTemplateItem, {
              id: newItemId,
              sectionId: newSectionId,
              prompt: item.prompt,
              guidance: item.guidance,
              answerType: item.answerType,
              required: item.required,
              unit: item.unit,
              minValue: item.minValue,
              maxValue: item.maxValue,
              hazardTypeId: item.hazardTypeId,
              legalReference: item.legalReference,
              sortOrder: item.sortOrder,
              sourceItemId: item.id,
            }),
          );
        }
      }
    });

    await this.copyLegalLinksForDraft(itemIdMap);
    const newVersion = await this.versionRepository.findOneOrFail({
      where: { id: newVersionId },
    });
    return this.loadVersionDetail(newVersion);
  }

  private async copyLegalLinksForDraft(
    itemIdMap: Map<string, string>,
  ): Promise<void> {
    if (!itemIdMap.size) return;
    const sourceIds = [...itemIdMap.keys()];
    const links = await this.legalLinkRepository.find({
      where: {
        recordType: LEGAL_LINK_INSPECTION_TEMPLATE_ITEM,
        recordId: In(sourceIds),
      },
    });
    if (!links.length) return;
    const now = this.now();
    await this.dataSource.transaction(async (manager) => {
      for (const link of links) {
        const targetId = itemIdMap.get(link.recordId);
        if (!targetId) continue;
        await manager.save(
          manager.create(LegalRequirementLink, {
            id: uuidv4(),
            legalRequirementId: link.legalRequirementId,
            recordType: LEGAL_LINK_INSPECTION_TEMPLATE_ITEM,
            recordId: targetId,
            createdById: link.createdById,
            createdAt: now,
          }),
        );
      }
    });
  }

  async publishDraft(
    templateId: string,
    dto: PublishDraftDto,
    user: UserRequest,
  ): Promise<InspectionTemplateDetailDto> {
    await this.getTemplateOrThrow(templateId);
    const draft = await this.versionRepository.findOne({
      where: {
        templateId,
        status: InspectionTemplateVersionStatus.DRAFT,
      },
    });
    if (!draft) {
      throw new BadRequestException(inspectionHttpError('INSPECTION_006'));
    }
    const sections = await this.sectionRepository.find({
      where: { versionId: draft.id },
      relations: ['items'],
    });
    const itemCount = sections.reduce(
      (n, s) => n + (s.items?.length ?? 0),
      0,
    );
    if (itemCount === 0) {
      throw new BadRequestException(inspectionHttpError('INSPECTION_007'));
    }
    const now = this.now();
    await this.dataSource.transaction(async (manager) => {
      const published = await manager.findOne(InspectionTemplateVersion, {
        where: {
          templateId,
          status: InspectionTemplateVersionStatus.PUBLISHED,
        },
      });
      if (published) {
        published.status = InspectionTemplateVersionStatus.RETIRED;
        published.updatedAt = now;
        await manager.save(published);
      }
      draft.status = InspectionTemplateVersionStatus.PUBLISHED;
      draft.changeNote = dto.changeNote ?? draft.changeNote;
      draft.publishedAt = now;
      draft.publishedById = user.id;
      draft.updatedAt = now;
      await manager.save(draft);
      await manager.update(
        InspectionTemplate,
        { id: templateId },
        { updatedAt: now },
      );
    });
    return this.getDetail(templateId);
  }

  async retirePublished(templateId: string): Promise<InspectionTemplateDetailDto> {
    await this.getTemplateOrThrow(templateId);
    const published = await this.versionRepository.findOne({
      where: {
        templateId,
        status: InspectionTemplateVersionStatus.PUBLISHED,
      },
    });
    if (!published) {
      throw new BadRequestException(inspectionHttpError('INSPECTION_015'));
    }
    const now = this.now();
    published.status = InspectionTemplateVersionStatus.RETIRED;
    published.updatedAt = now;
    await this.versionRepository.save(published);
    await this.templateRepository.update(
      { id: templateId },
      { updatedAt: now },
    );
    return this.getDetail(templateId);
  }

  async refuseNonDraftUpdate(
    templateId: string,
    versionNumber: number,
  ): Promise<void> {
    const version = await this.findVersionByNumber(templateId, versionNumber);
    if (version.status !== InspectionTemplateVersionStatus.DRAFT) {
      throw new BadRequestException(inspectionHttpError('INSPECTION_005'));
    }
  }

  async copyTemplate(
    sourceId: string,
    user: UserRequest,
  ): Promise<InspectionTemplateDetailDto> {
    const source = await this.getTemplateOrThrow(sourceId);
    const published = await this.versionRepository.findOne({
      where: {
        templateId: sourceId,
        status: InspectionTemplateVersionStatus.PUBLISHED,
      },
    });
    if (!published) {
      throw new BadRequestException(inspectionHttpError('INSPECTION_004'));
    }
    const now = this.now();
    const newTemplateId = uuidv4();
    const newVersionId = uuidv4();
    const publishedSections = await this.sectionRepository.find({
      where: { versionId: published.id },
      relations: ['items'],
    });
    const siteLinks = await this.templateSiteRepository.find({
      where: { templateId: sourceId },
    });
    const equipmentLinks = await this.templateEquipmentRepository.find({
      where: { templateId: sourceId },
    });
    const clauseLinks = await this.templateClauseRepository.find({
      where: { templateId: sourceId },
    });

    await this.dataSource.transaction(async (manager) => {
      await manager.save(
        manager.create(InspectionTemplate, {
          id: newTemplateId,
          name: `${source.name} (copy)`,
          description: source.description,
          kind: source.kind,
          isStarter: false,
          seedKey: null,
          createdById: user.id,
          createdAt: now,
          updatedAt: now,
          deleted: false,
        }),
      );
      await manager.save(
        manager.create(InspectionTemplateVersion, {
          id: newVersionId,
          templateId: newTemplateId,
          versionNumber: 1,
          status: InspectionTemplateVersionStatus.PUBLISHED,
          changeNote: null,
          publishedAt: now,
          publishedById: user.id,
          createdById: user.id,
          createdAt: now,
          updatedAt: now,
        }),
      );
      for (const section of publishedSections) {
        const newSectionId = uuidv4();
        await manager.save(
          manager.create(InspectionTemplateSection, {
            id: newSectionId,
            versionId: newVersionId,
            title: section.title,
            description: section.description,
            sortOrder: section.sortOrder,
          }),
        );
        for (const item of section.items ?? []) {
          await manager.save(
            manager.create(InspectionTemplateItem, {
              id: uuidv4(),
              sectionId: newSectionId,
              prompt: item.prompt,
              guidance: item.guidance,
              answerType: item.answerType,
              required: item.required,
              unit: item.unit,
              minValue: item.minValue,
              maxValue: item.maxValue,
              hazardTypeId: item.hazardTypeId,
              legalReference: item.legalReference,
              sortOrder: item.sortOrder,
              sourceItemId: null,
            }),
          );
        }
      }
      for (const link of siteLinks) {
        await manager.save(
          manager.create(InspectionTemplateSite, {
            id: uuidv4(),
            templateId: newTemplateId,
            siteId: link.siteId,
            siteAreaId: link.siteAreaId,
          }),
        );
      }
      for (const link of equipmentLinks) {
        await manager.save(
          manager.create(InspectionTemplateEquipmentType, {
            id: uuidv4(),
            templateId: newTemplateId,
            equipmentTypeId: link.equipmentTypeId,
          }),
        );
      }
      for (const link of clauseLinks) {
        await manager.save(
          manager.create(InspectionTemplateClause, {
            id: uuidv4(),
            templateId: newTemplateId,
            clauseId: link.clauseId,
          }),
        );
      }
    });
    return this.getDetail(newTemplateId);
  }

  async updateLinks(
    templateId: string,
    dto: UpdateTemplateLinksDto,
  ): Promise<InspectionTemplateDetailDto> {
    await this.getTemplateOrThrow(templateId);
    if (dto.sites) {
      for (const site of dto.sites) {
        try {
          await this.sitesService.assertSiteLink(site.siteId, site.siteAreaId ?? null);
        } catch {
          throw new BadRequestException(inspectionHttpError('INSPECTION_020'));
        }
      }
    }
    if (dto.equipmentTypeIds?.length) {
      const count = await this.equipmentTypeRepository.count({
        where: { id: In(dto.equipmentTypeIds), deleted: false },
      });
      if (count !== new Set(dto.equipmentTypeIds).size) {
        throw new BadRequestException(inspectionHttpError('INSPECTION_017'));
      }
    }
    if (dto.clauseIds?.length) {
      const count = await this.clauseRepository.count({
        where: { id: In(dto.clauseIds), deleted: false },
      });
      if (count !== new Set(dto.clauseIds).size) {
        throw new BadRequestException(inspectionHttpError('INSPECTION_018'));
      }
    }
    await this.dataSource.transaction(async (manager) => {
      if (dto.sites !== undefined) {
        await manager.delete(InspectionTemplateSite, { templateId });
        for (const site of dto.sites) {
          await manager.save(
            manager.create(InspectionTemplateSite, {
              id: uuidv4(),
              templateId,
              siteId: site.siteId,
              siteAreaId: site.siteAreaId ?? null,
            }),
          );
        }
      }
      if (dto.equipmentTypeIds !== undefined) {
        await manager.delete(InspectionTemplateEquipmentType, { templateId });
        for (const equipmentTypeId of dto.equipmentTypeIds) {
          await manager.save(
            manager.create(InspectionTemplateEquipmentType, {
              id: uuidv4(),
              templateId,
              equipmentTypeId,
            }),
          );
        }
      }
      if (dto.clauseIds !== undefined) {
        await manager.delete(InspectionTemplateClause, { templateId });
        for (const clauseId of dto.clauseIds) {
          await manager.save(
            manager.create(InspectionTemplateClause, {
              id: uuidv4(),
              templateId,
              clauseId,
            }),
          );
        }
      }
      await manager.update(
        InspectionTemplate,
        { id: templateId },
        { updatedAt: this.now() },
      );
    });
    return this.getDetail(templateId);
  }

  async listEquipmentTypes(): Promise<EquipmentTypeResponseDto[]> {
    const rows = await this.equipmentTypeRepository.find({
      where: { deleted: false },
      order: { name: 'ASC' },
    });
    return rows.map((row) => this.mapEquipmentType(row));
  }

  async getEquipmentType(id: string): Promise<EquipmentTypeResponseDto> {
    const row = await this.equipmentTypeRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row) {
      throw new NotFoundException(inspectionHttpError('INSPECTION_017'));
    }
    return this.mapEquipmentType(row);
  }

  private mapEquipmentType(row: EquipmentType): EquipmentTypeResponseDto {
    return {
      id: row.id,
      name: row.name,
      description: row.description,
      seedKey: row.seedKey,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  async createEquipmentType(
    dto: CreateEquipmentTypeDto,
  ): Promise<EquipmentTypeResponseDto> {
    const existing = await this.equipmentTypeRepository.findOne({
      where: { name: dto.name, deleted: false },
    });
    if (existing) {
      throw new BadRequestException(inspectionHttpError('INSPECTION_019'));
    }
    const now = this.now();
    const row = await this.equipmentTypeRepository.save(
      this.equipmentTypeRepository.create({
        id: uuidv4(),
        name: dto.name,
        description: dto.description ?? null,
        seedKey: null,
        createdAt: now,
        updatedAt: now,
        deleted: false,
      }),
    );
    return this.mapEquipmentType(row);
  }

  async updateEquipmentType(
    id: string,
    dto: UpdateEquipmentTypeDto,
  ): Promise<EquipmentTypeResponseDto> {
    const row = await this.equipmentTypeRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row) {
      throw new NotFoundException(inspectionHttpError('INSPECTION_017'));
    }
    if (dto.name && dto.name !== row.name) {
      const duplicate = await this.equipmentTypeRepository.findOne({
        where: { name: dto.name, deleted: false },
      });
      if (duplicate) {
        throw new BadRequestException(inspectionHttpError('INSPECTION_019'));
      }
      row.name = dto.name;
    }
    if (dto.description !== undefined) {
      row.description = dto.description;
    }
    row.updatedAt = this.now();
    await this.equipmentTypeRepository.save(row);
    return this.mapEquipmentType(row);
  }

  async deleteEquipmentType(id: string): Promise<void> {
    const row = await this.equipmentTypeRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row) {
      throw new NotFoundException(inspectionHttpError('INSPECTION_017'));
    }
    row.deleted = true;
    row.updatedAt = this.now();
    await this.equipmentTypeRepository.save(row);
  }

  /** Exported for specs: validate before persisting draft content. */
  validateDraftContent(sections: DraftSectionDto[]): void {
    validateDraftSections(sections);
    if (countDraftItems(sections) === 0) {
      // empty allowed on save; publish checks separately
    }
  }

  async assertItemLinkable(itemId: string): Promise<void> {
    const item = await this.itemRepository.findOne({
      where: { id: itemId },
      relations: ['section', 'section.version', 'section.version.template'],
    });
    const template = item?.section?.version?.template;
    if (!item || !template || template.deleted) {
      throw new BadRequestException(inspectionHttpError('INSPECTION_021'));
    }
  }
}