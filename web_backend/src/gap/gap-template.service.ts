import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { Clause } from '../standards/entities/clause.entity';
import { ClauseDocumentedInformation } from '../standards/entities/clause-documented-information.entity';
import { StandardVersion } from '../standards/entities/standard-version.entity';
import { UserRequest } from '../permissions/dto';
import {
  CreateGapQuestionDto,
  CreateGapScaleDto,
  CreateGapTemplateDto,
  GapQuestionResponseDto,
  GapScaleLevelDto,
  GapScaleResponseDto,
  GapTemplateResponseDto,
  UpdateGapQuestionDto,
  UpdateGapScaleDto,
  UpdateGapTemplateDto,
} from './dtos';
import { GapScale } from './entities/gap-scale.entity';
import { GapScaleLevel } from './entities/gap-scale-level.entity';
import {
  GapTemplate,
  GapTemplateStatus,
} from './entities/gap-template.entity';
import { GapQuestion } from './entities/gap-question.entity';
import { gapHttpError } from './gap.errors';
import {
  BUILTIN_CONFORMITY_LEVELS,
  BUILTIN_SCALE_CONFORMITY_ID,
} from './gap-builtin';

const BUILTIN_LEVEL_LOOKUP: GapScaleLevel[] = BUILTIN_CONFORMITY_LEVELS.map(
  (l) =>
    ({
      id: l.id,
      scaleId: BUILTIN_SCALE_CONFORMITY_ID,
      value: l.value,
      key: l.key,
      label: l.label,
      scorePercent: l.scorePercent === null ? null : String(l.scorePercent),
      isGap: l.isGap,
      isNotApplicable: l.isNotApplicable,
      color: l.color,
      sortOrder: l.sortOrder,
    }) as GapScaleLevel,
);

@Injectable()
export class GapTemplateService {
  constructor(
    @InjectRepository(GapScale)
    private readonly scaleRepository: Repository<GapScale>,
    @InjectRepository(GapScaleLevel)
    private readonly levelRepository: Repository<GapScaleLevel>,
    @InjectRepository(GapTemplate)
    private readonly templateRepository: Repository<GapTemplate>,
    @InjectRepository(GapQuestion)
    private readonly questionRepository: Repository<GapQuestion>,
    @InjectRepository(StandardVersion)
    private readonly versionRepository: Repository<StandardVersion>,
    @InjectRepository(Clause)
    private readonly clauseRepository: Repository<Clause>,
    @InjectRepository(ClauseDocumentedInformation)
    private readonly diRepository: Repository<ClauseDocumentedInformation>,
  ) {}

  validateScaleLevels(levels: GapScaleLevelDto[]): void {
    if (levels.length < 2) {
      throw new BadRequestException(gapHttpError('GAP_004'));
    }
    const naCount = levels.filter((l) => l.isNotApplicable).length;
    if (naCount > 1) {
      throw new BadRequestException(gapHttpError('GAP_005'));
    }
    for (const level of levels) {
      if (level.isNotApplicable) {
        continue;
      }
      if (
        level.scorePercent === null ||
        level.scorePercent === undefined ||
        level.scorePercent < 0 ||
        level.scorePercent > 100
      ) {
        throw new BadRequestException(gapHttpError('GAP_006'));
      }
    }
  }

  private mapScale(scale: GapScale, levels: GapScaleLevel[]): GapScaleResponseDto {
    return {
      id: scale.id,
      key: scale.key,
      name: scale.name,
      builtIn: scale.builtIn,
      levels: levels
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((l) => ({
          id: l.id,
          value: l.value,
          key: l.key,
          label: l.label,
          scorePercent:
            l.scorePercent === null ? null : Number(l.scorePercent),
          isGap: l.isGap,
          isNotApplicable: l.isNotApplicable,
          color: l.color,
          sortOrder: l.sortOrder,
        })),
    };
  }

  async listScales(): Promise<GapScaleResponseDto[]> {
    const scales = await this.scaleRepository.find({
      where: { deleted: false },
      order: { name: 'ASC' },
    });
    const result: GapScaleResponseDto[] = [];
    for (const scale of scales) {
      const levels = await this.levelRepository.find({
        where: { scaleId: scale.id },
      });
      result.push(this.mapScale(scale, levels));
    }
    return result;
  }

  async getScale(id: string): Promise<GapScaleResponseDto> {
    const scale = await this.scaleRepository.findOne({
      where: { id, deleted: false },
    });
    if (!scale) {
      throw new NotFoundException(gapHttpError('GAP_001'));
    }
    const levels = await this.levelRepository.find({ where: { scaleId: id } });
    return this.mapScale(scale, levels);
  }

  private async saveScaleLevels(scaleId: string, levels: GapScaleLevelDto[]) {
    await this.levelRepository.delete({ scaleId });
    for (const level of levels) {
      await this.levelRepository.save(
        this.levelRepository.create({
          id: level.id ?? uuidv4(),
          scaleId,
          value: level.value,
          key: level.key ?? null,
          label: level.label,
          scorePercent:
            level.isNotApplicable || level.scorePercent === null
              ? null
              : String(level.scorePercent),
          isGap: level.isGap,
          isNotApplicable: level.isNotApplicable,
          color: level.color,
          sortOrder: level.sortOrder,
        }),
      );
    }
  }

  async createScale(
    dto: CreateGapScaleDto,
    user: UserRequest,
  ): Promise<GapScaleResponseDto> {
    this.validateScaleLevels(dto.levels);
    const now = Date.now();
    const scale = await this.scaleRepository.save(
      this.scaleRepository.create({
        id: uuidv4(),
        key: null,
        name: dto.name.trim(),
        builtIn: false,
        createdById: user.id,
        createdAt: now,
        updatedAt: now,
        deleted: false,
      }),
    );
    await this.saveScaleLevels(scale.id, dto.levels);
    return this.getScale(scale.id);
  }

  async updateScale(id: string, dto: UpdateGapScaleDto): Promise<GapScaleResponseDto> {
    const scale = await this.scaleRepository.findOne({
      where: { id, deleted: false },
    });
    if (!scale) {
      throw new NotFoundException(gapHttpError('GAP_001'));
    }
    if (scale.builtIn) {
      throw new BadRequestException(gapHttpError('GAP_002'));
    }
    this.validateScaleLevels(dto.levels);
    scale.name = dto.name.trim();
    scale.updatedAt = Date.now();
    await this.scaleRepository.save(scale);
    await this.saveScaleLevels(id, dto.levels);
    return this.getScale(id);
  }

  async deleteScale(id: string): Promise<void> {
    const scale = await this.scaleRepository.findOne({
      where: { id, deleted: false },
    });
    if (!scale) {
      throw new NotFoundException(gapHttpError('GAP_001'));
    }
    if (scale.builtIn) {
      throw new BadRequestException(gapHttpError('GAP_003'));
    }
    scale.deleted = true;
    scale.updatedAt = Date.now();
    await this.scaleRepository.save(scale);
  }

  private mapTemplate(row: GapTemplate): GapTemplateResponseDto {
    return {
      id: row.id,
      standardVersionId: row.standardVersionId,
      name: row.name,
      description: row.description,
      scaleId: row.scaleId,
      twoPart: row.twoPart,
      implementedWindowMonths: row.implementedWindowMonths,
      status: row.status,
      builtIn: row.builtIn,
    };
  }

  async listTemplates(): Promise<GapTemplateResponseDto[]> {
    const rows = await this.templateRepository.find({
      where: { deleted: false },
      order: { name: 'ASC' },
    });
    return rows.map((r) => this.mapTemplate(r));
  }

  async getTemplate(id: string): Promise<GapTemplateResponseDto> {
    const row = await this.templateRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row) {
      throw new NotFoundException(gapHttpError('GAP_007'));
    }
    return this.mapTemplate(row);
  }

  async createTemplate(
    dto: CreateGapTemplateDto,
    user: UserRequest,
  ): Promise<GapTemplateResponseDto> {
    const version = await this.versionRepository.findOne({
      where: { id: dto.standardVersionId, deleted: false },
    });
    if (!version) {
      throw new BadRequestException(gapHttpError('GAP_026'));
    }
    await this.getScale(dto.scaleId);
    const now = Date.now();
    const row = await this.templateRepository.save(
      this.templateRepository.create({
        id: uuidv4(),
        standardVersionId: dto.standardVersionId,
        name: dto.name.trim(),
        description: dto.description ?? null,
        scaleId: dto.scaleId,
        twoPart: dto.twoPart ?? true,
        implementedWindowMonths: dto.implementedWindowMonths ?? 12,
        status: GapTemplateStatus.DRAFT,
        builtIn: false,
        createdById: user.id,
        createdAt: now,
        updatedAt: now,
        deleted: false,
      }),
    );
    return this.mapTemplate(row);
  }

  private assertTemplateEditable(template: GapTemplate): void {
    if (template.builtIn) {
      throw new BadRequestException(gapHttpError('GAP_008'));
    }
    if (template.status !== GapTemplateStatus.DRAFT) {
      throw new BadRequestException(gapHttpError('GAP_011'));
    }
  }

  async updateTemplate(
    id: string,
    dto: UpdateGapTemplateDto,
  ): Promise<GapTemplateResponseDto> {
    const template = await this.templateRepository.findOne({
      where: { id, deleted: false },
    });
    if (!template) {
      throw new NotFoundException(gapHttpError('GAP_007'));
    }
    this.assertTemplateEditable(template);
    if (dto.scaleId) {
      await this.getScale(dto.scaleId);
      template.scaleId = dto.scaleId;
    }
    if (dto.name !== undefined) {
      template.name = dto.name.trim();
    }
    if (dto.description !== undefined) {
      template.description = dto.description;
    }
    if (dto.twoPart !== undefined) {
      template.twoPart = dto.twoPart;
    }
    if (dto.implementedWindowMonths !== undefined) {
      template.implementedWindowMonths = dto.implementedWindowMonths;
    }
    template.updatedAt = Date.now();
    await this.templateRepository.save(template);
    return this.mapTemplate(template);
  }

  async deleteTemplate(id: string): Promise<void> {
    const template = await this.templateRepository.findOne({
      where: { id, deleted: false },
    });
    if (!template) {
      throw new NotFoundException(gapHttpError('GAP_007'));
    }
    if (template.builtIn) {
      throw new BadRequestException(gapHttpError('GAP_009'));
    }
    template.deleted = true;
    template.updatedAt = Date.now();
    await this.templateRepository.save(template);
  }

  async copyTemplate(id: string, user: UserRequest): Promise<GapTemplateResponseDto> {
    const source = await this.templateRepository.findOne({
      where: { id, deleted: false },
    });
    if (!source) {
      throw new NotFoundException(gapHttpError('GAP_007'));
    }
    const now = Date.now();
    const copy = await this.templateRepository.save(
      this.templateRepository.create({
        id: uuidv4(),
        standardVersionId: source.standardVersionId,
        name: `${source.name} (copy)`,
        description: source.description,
        scaleId: source.scaleId,
        twoPart: source.twoPart,
        implementedWindowMonths: source.implementedWindowMonths,
        status: GapTemplateStatus.DRAFT,
        builtIn: false,
        createdById: user.id,
        createdAt: now,
        updatedAt: now,
        deleted: false,
      }),
    );
    const questions = await this.questionRepository.find({
      where: { templateId: source.id, deleted: false },
    });
    for (const q of questions) {
      await this.questionRepository.save(
        this.questionRepository.create({
          id: uuidv4(),
          templateId: copy.id,
          clauseId: q.clauseId,
          clauseDocumentedInformationId: q.clauseDocumentedInformationId,
          text: q.text,
          guidance: q.guidance,
          sortOrder: q.sortOrder,
          createdAt: now,
          updatedAt: now,
          deleted: false,
        }),
      );
    }
    return this.mapTemplate(copy);
  }

  async setTemplateStatus(
    id: string,
    status: GapTemplateStatus,
  ): Promise<GapTemplateResponseDto> {
    const template = await this.templateRepository.findOne({
      where: { id, deleted: false },
    });
    if (!template) {
      throw new NotFoundException(gapHttpError('GAP_007'));
    }
    if (template.builtIn) {
      throw new BadRequestException(gapHttpError('GAP_008'));
    }
    const allowed: Record<GapTemplateStatus, GapTemplateStatus[]> = {
      [GapTemplateStatus.DRAFT]: [
        GapTemplateStatus.PUBLISHED,
        GapTemplateStatus.RETIRED,
      ],
      [GapTemplateStatus.PUBLISHED]: [GapTemplateStatus.RETIRED],
      [GapTemplateStatus.RETIRED]: [GapTemplateStatus.DRAFT],
    };
    if (!allowed[template.status]?.includes(status)) {
      throw new BadRequestException(gapHttpError('GAP_025'));
    }
    template.status = status;
    template.updatedAt = Date.now();
    await this.templateRepository.save(template);
    return this.mapTemplate(template);
  }

  async listQuestions(templateId: string): Promise<GapQuestionResponseDto[]> {
    await this.getTemplate(templateId);
    const rows = await this.questionRepository.find({
      where: { templateId, deleted: false },
      order: { sortOrder: 'ASC' },
    });
    return rows.map((q) => ({
      id: q.id,
      templateId: q.templateId,
      clauseId: q.clauseId,
      clauseDocumentedInformationId: q.clauseDocumentedInformationId,
      text: q.text,
      guidance: q.guidance,
      sortOrder: q.sortOrder,
    }));
  }

  private async assertClauseOnVersion(
    clauseId: string,
    standardVersionId: string,
  ): Promise<void> {
    const clause = await this.clauseRepository.findOne({
      where: { id: clauseId, deleted: false },
    });
    if (!clause || clause.standardVersionId !== standardVersionId) {
      throw new BadRequestException(gapHttpError('GAP_024'));
    }
  }

  async createQuestion(
    templateId: string,
    dto: CreateGapQuestionDto,
  ): Promise<GapQuestionResponseDto> {
    const template = await this.templateRepository.findOne({
      where: { id: templateId, deleted: false },
    });
    if (!template) {
      throw new NotFoundException(gapHttpError('GAP_007'));
    }
    this.assertTemplateEditable(template);
    await this.assertClauseOnVersion(dto.clauseId, template.standardVersionId);
    if (dto.clauseDocumentedInformationId) {
      const di = await this.diRepository.findOne({
        where: {
          id: dto.clauseDocumentedInformationId,
          clauseId: dto.clauseId,
          deleted: false,
        },
      });
      if (!di) {
        throw new BadRequestException(gapHttpError('GAP_024'));
      }
    }
    const now = Date.now();
    const row = await this.questionRepository.save(
      this.questionRepository.create({
        id: uuidv4(),
        templateId,
        clauseId: dto.clauseId,
        clauseDocumentedInformationId:
          dto.clauseDocumentedInformationId ?? null,
        text: dto.text.trim(),
        guidance: dto.guidance ?? null,
        sortOrder: dto.sortOrder ?? now,
        createdAt: now,
        updatedAt: now,
        deleted: false,
      }),
    );
    return {
      id: row.id,
      templateId: row.templateId,
      clauseId: row.clauseId,
      clauseDocumentedInformationId: row.clauseDocumentedInformationId,
      text: row.text,
      guidance: row.guidance,
      sortOrder: row.sortOrder,
    };
  }

  async updateQuestion(
    templateId: string,
    questionId: string,
    dto: UpdateGapQuestionDto,
  ): Promise<GapQuestionResponseDto> {
    const template = await this.templateRepository.findOne({
      where: { id: templateId, deleted: false },
    });
    if (!template) {
      throw new NotFoundException(gapHttpError('GAP_007'));
    }
    this.assertTemplateEditable(template);
    const row = await this.questionRepository.findOne({
      where: { id: questionId, templateId, deleted: false },
    });
    if (!row) {
      throw new NotFoundException(gapHttpError('GAP_012'));
    }
    await this.assertClauseOnVersion(dto.clauseId, template.standardVersionId);
    row.clauseId = dto.clauseId;
    row.clauseDocumentedInformationId =
      dto.clauseDocumentedInformationId ?? null;
    row.text = dto.text.trim();
    row.guidance = dto.guidance ?? null;
    if (dto.sortOrder !== undefined) {
      row.sortOrder = dto.sortOrder;
    }
    row.updatedAt = Date.now();
    await this.questionRepository.save(row);
    return {
      id: row.id,
      templateId: row.templateId,
      clauseId: row.clauseId,
      clauseDocumentedInformationId: row.clauseDocumentedInformationId,
      text: row.text,
      guidance: row.guidance,
      sortOrder: row.sortOrder,
    };
  }

  async deleteQuestion(templateId: string, questionId: string): Promise<void> {
    const template = await this.templateRepository.findOne({
      where: { id: templateId, deleted: false },
    });
    if (!template) {
      throw new NotFoundException(gapHttpError('GAP_007'));
    }
    this.assertTemplateEditable(template);
    const row = await this.questionRepository.findOne({
      where: { id: questionId, templateId, deleted: false },
    });
    if (!row) {
      throw new NotFoundException(gapHttpError('GAP_012'));
    }
    row.deleted = true;
    row.updatedAt = Date.now();
    await this.questionRepository.save(row);
  }

  /** Seeded built-in conformity levels (tests). */
  builtinConformityLevels(): GapScaleLevel[] {
    return BUILTIN_LEVEL_LOOKUP;
  }
}