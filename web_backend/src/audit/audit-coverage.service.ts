import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { SitesService } from '../sites/sites.service';
import { Site } from '../sites/entities/site.entity';
import { Clause } from '../standards/entities/clause.entity';
import { StandardVersion } from '../standards/entities/standard-version.entity';
import { ClauseKind } from '../standards/standards.enums';
import { auditHttpError } from './audit.errors';
import {
  buildCoverageMatrix,
  CoverageInstanceInput,
  CoverageScheduleEntryInput,
  instanceCalendarYear,
  processRowKey,
  programCycleYears,
} from './coverage';
import { AuditProgram } from './entities/audit-program.entity';
import {
  AuditFrequencyDecision,
  AuditFrequencyDecisionKind,
  AuditFrequencySubjectType,
} from './entities/audit-frequency-decision.entity';
import {
  AuditInstance,
  AuditInstanceStatus,
} from './entities/audit-instance.entity';
import { AuditProgramScheduleEntry } from './entities/audit-program-schedule-entry.entity';
import { AuditScheduleEntryClause } from './entities/audit-schedule-entry-clause.entity';
import { AuditChecklistResponse } from './entities/audit-checklist-response.entity';
import { ChecklistQuestionClause } from './entities/checklist-question-clause.entity';
import { AuditPlanningSignalRegistry } from './planning/audit-planning-signal-registry';
import {
  suggestedIntervalMonths,
  totalScoreFromSignals,
} from './planning/frequency';
import {
  AuditFrequencySuggestionDto,
  AuditPlanningSignalViewDto,
  RecordAuditFrequencyDecisionDto,
} from './dtos';

@Injectable()
export class AuditCoverageService {
  constructor(
    @InjectRepository(AuditProgram)
    private readonly programRepository: Repository<AuditProgram>,
    @InjectRepository(AuditInstance)
    private readonly instanceRepository: Repository<AuditInstance>,
    @InjectRepository(AuditProgramScheduleEntry)
    private readonly scheduleRepository: Repository<AuditProgramScheduleEntry>,
    @InjectRepository(AuditScheduleEntryClause)
    private readonly entryClauseRepository: Repository<AuditScheduleEntryClause>,
    @InjectRepository(Clause)
    private readonly clauseRepository: Repository<Clause>,
    @InjectRepository(StandardVersion)
    private readonly standardVersionRepository: Repository<StandardVersion>,
    @InjectRepository(AuditChecklistResponse)
    private readonly responseRepository: Repository<AuditChecklistResponse>,
    @InjectRepository(ChecklistQuestionClause)
    private readonly questionClauseRepository: Repository<ChecklistQuestionClause>,
    @InjectRepository(AuditFrequencyDecision)
    private readonly decisionRepository: Repository<AuditFrequencyDecision>,
    @InjectRepository(Site)
    private readonly siteRepository: Repository<Site>,
    private readonly sitesService: SitesService,
    private readonly signalRegistry: AuditPlanningSignalRegistry,
  ) {}

  async getProgramOrThrow(programId: string): Promise<AuditProgram> {
    const program = await this.programRepository.findOne({
      where: { id: programId, deleted: false },
    });
    if (!program) {
      throw new NotFoundException(auditHttpError('AUDIT_026'));
    }
    return program;
  }

  async getCoverage(programId: string, standardVersionId: string) {
    const program = await this.getProgramOrThrow(programId);
    if (!program.startDate || !program.duration) {
      throw new BadRequestException(auditHttpError('AUDIT_078'));
    }
    const version = await this.standardVersionRepository.findOne({
      where: { id: standardVersionId },
    });
    if (!version) {
      throw new NotFoundException(auditHttpError('AUDIT_110'));
    }

    const years = programCycleYears(program.startDate, program.duration);
    const clauses = await this.loadClauseInputs(standardVersionId);
    const sites = await this.loadActiveSites();
    const { instances, scheduleEntries } = await this.loadCoverageFacts(programId);

    return buildCoverageMatrix({
      years,
      clauses,
      sites,
      instances,
      scheduleEntries,
    });
  }

  private async loadClauseInputs(standardVersionId: string) {
    const rows = await this.clauseRepository.find({
      where: { standardVersionId, deleted: false },
      relations: ['applicability'],
      order: { sortOrder: 'ASC' },
    });
    const childClauseIds = new Set(
      rows.filter((c) => c.parentId).map((c) => c.parentId as string),
    );
    return rows.map((clause) => {
      const applicable =
        !clause.applicability || clause.applicability.applicable !== false;
      const isLeafClause =
        clause.kind === ClauseKind.CLAUSE && !childClauseIds.has(clause.id);
      return {
        id: clause.id,
        number: clause.number,
        title: clause.title,
        parentId: clause.parentId,
        isLeafClause,
        applicable,
      };
    });
  }

  private async loadActiveSites() {
    const all = await this.siteRepository.find({ where: { deleted: false } });
    const now = Date.now();
    return all
      .filter((site) => this.sitesService.isSiteActiveAt(site, now))
      .map((site) => ({ id: site.id, name: site.name }));
  }

  private async loadCoverageFacts(programId: string): Promise<{
    instances: CoverageInstanceInput[];
    scheduleEntries: CoverageScheduleEntryInput[];
  }> {
    const instances = await this.instanceRepository.find({
      where: { auditProgramId: programId, deleted: false },
      relations: [
        'checklistVersions',
        'checklistVersions.checklistDefinitionVersion',
        'checklistVersions.checklistDefinitionVersion.sections',
        'checklistVersions.checklistDefinitionVersion.sections.questions',
        'checklistVersions.checklistDefinitionVersion.sections.subsections',
        'checklistVersions.checklistDefinitionVersion.sections.subsections.questions',
      ],
    });

    const scheduleRows = await this.scheduleRepository.find({
      where: { auditProgramId: programId },
      relations: ['plannedClauses'],
    });

    const entryByInstanceId = new Map<string, AuditProgramScheduleEntry>();
    for (const entry of scheduleRows) {
      if (entry.auditInstanceId) {
        entryByInstanceId.set(entry.auditInstanceId, entry);
      }
    }

    const responses = await this.responseRepository.find({
      where: { auditInstanceId: In(instances.map((i) => i.id)) },
    });
    const responsesByInstance = new Map<string, AuditChecklistResponse[]>();
    for (const response of responses) {
      const list = responsesByInstance.get(response.auditInstanceId) ?? [];
      list.push(response);
      responsesByInstance.set(response.auditInstanceId, list);
    }

    const checklistQuestionIds = this.collectChecklistQuestionIds(instances);
    const allQuestionIds = [
      ...new Set([
        ...responses.map((r) => r.questionDefinitionId),
        ...checklistQuestionIds,
      ]),
    ];
    const questionClauseLinks = allQuestionIds.length
      ? await this.questionClauseRepository.find({
          where: { questionDefinitionId: In(allQuestionIds) },
        })
      : [];
    const clausesByQuestion = new Map<string, string[]>();
    for (const link of questionClauseLinks) {
      const list = clausesByQuestion.get(link.questionDefinitionId) ?? [];
      list.push(link.clauseId);
      clausesByQuestion.set(link.questionDefinitionId, list);
    }

    const instanceInputs: CoverageInstanceInput[] = [];
    for (const instance of instances) {
      const entry = entryByInstanceId.get(instance.id);
      const processKey = entry ? processRowKey(entry.process) : null;
      const auditedClauseIds = new Set<string>();
      const plannedFromChecklist = this.plannedClausesForInstance(
        instance,
        clausesByQuestion,
      );
      for (const response of responsesByInstance.get(instance.id) ?? []) {
        if (!response.responseAnswer?.trim()) {
          continue;
        }
        for (const clauseId of clausesByQuestion.get(response.questionDefinitionId) ??
          []) {
          auditedClauseIds.add(clauseId);
        }
      }
      instanceInputs.push({
        id: instance.id,
        status: instance.status,
        year: instanceCalendarYear(instance.endDate, instance.startDate),
        siteId: instance.siteId ?? null,
        processKey: processKey || null,
        auditedClauseIds: [...auditedClauseIds],
        plannedClauseIdsFromChecklist: plannedFromChecklist,
        postponedWithoutDate:
          instance.status === AuditInstanceStatus.POSTPONED && !instance.startDate,
      });
    }

    const scheduleEntries: CoverageScheduleEntryInput[] = scheduleRows.map(
      (entry) => ({
        id: entry.id,
        year: entry.year,
        siteId: entry.siteId ?? null,
        process: entry.process,
        deleted: entry.deleted,
        plannedClauseIds: (entry.plannedClauses ?? []).map((l) => l.clauseId),
      }),
    );

    return { instances: instanceInputs, scheduleEntries };
  }

  private collectChecklistQuestionIds(instances: AuditInstance[]): string[] {
    const questionIds: string[] = [];
    for (const instance of instances) {
      questionIds.push(...this.listChecklistQuestionIds(instance));
    }
    return questionIds;
  }

  private listChecklistQuestionIds(instance: AuditInstance): string[] {
    const questionIds: string[] = [];
    for (const version of instance.checklistVersions ?? []) {
      const defVersion = version.checklistDefinitionVersion;
      if (!defVersion) {
        continue;
      }
      for (const section of defVersion.sections ?? []) {
        for (const question of section.questions ?? []) {
          questionIds.push(question.id);
        }
        for (const subsection of section.subsections ?? []) {
          for (const question of subsection.questions ?? []) {
            questionIds.push(question.id);
          }
        }
      }
    }
    return questionIds;
  }

  private plannedClausesForInstance(
    instance: AuditInstance,
    clausesByQuestion: Map<string, string[]>,
  ): string[] {
    const clauseIds = new Set<string>();
    for (const questionId of this.listChecklistQuestionIds(instance)) {
      for (const clauseId of clausesByQuestion.get(questionId) ?? []) {
        clauseIds.add(clauseId);
      }
    }
    return [...clauseIds];
  }

  async getFrequencySuggestions(programId: string) {
    await this.getProgramOrThrow(programId);
    const sites = await this.loadActiveSites();
    const since = new Date();
    since.setMonth(since.getMonth() - 12);

    const processNames = await this.loadDistinctProcesses(programId);
    const latestDecisions = await this.loadLatestDecisions(programId);

    const siteSuggestions: AuditFrequencySuggestionDto[] = [];
    for (const site of sites) {
      const subject = {
        type: 'site' as const,
        siteId: site.id,
        auditProgramId: programId,
      };
      const signals = await this.computeSignals(subject, since);
      const score = totalScoreFromSignals(signals);
      const suggested = suggestedIntervalMonths(score);
      siteSuggestions.push({
        subjectType: 'site' as const,
        siteId: site.id,
        siteName: site.name,
        processName: null,
        signals,
        score,
        suggestedIntervalMonths: suggested,
        currentDecision: latestDecisions.get(`site:${site.id}`)
          ? this.decisionToView(latestDecisions.get(`site:${site.id}`)!)
          : null,
      });
    }

    const processSuggestions: AuditFrequencySuggestionDto[] = [];
    for (const processName of processNames) {
      const subject = {
        type: 'process' as const,
        processName,
        auditProgramId: programId,
      };
      const signals = await this.computeSignals(subject, since);
      const score = totalScoreFromSignals(signals);
      const suggested = suggestedIntervalMonths(score);
      const key = `process:${processRowKey(processName)}`;
      processSuggestions.push({
        subjectType: 'process' as const,
        siteId: null,
        siteName: null,
        processName,
        signals,
        score,
        suggestedIntervalMonths: suggested,
        currentDecision: latestDecisions.get(key)
          ? this.decisionToView(latestDecisions.get(key)!)
          : null,
      });
    }

    return { sites: siteSuggestions, processes: processSuggestions };
  }

  private async computeSignals(
    subject:
      | { type: 'site'; siteId: string; auditProgramId: string }
      | { type: 'process'; processName: string; auditProgramId: string },
    since: Date,
  ) {
    const results: AuditPlanningSignalViewDto[] = [];
    for (const signal of this.signalRegistry.forSubject(subject)) {
      const outcome = await signal.points(subject, since);
      results.push({
        key: signal.key,
        labelKey: signal.labelKey,
        points: outcome.points,
        detail: outcome.detail,
      });
    }
    return results;
  }

  private async loadDistinctProcesses(programId: string): Promise<string[]> {
    const entries = await this.scheduleRepository.find({
      where: { auditProgramId: programId, deleted: false },
    });
    const labels = new Map<string, string>();
    for (const entry of entries) {
      const key = processRowKey(entry.process);
      if (!key) {
        continue;
      }
      if (!labels.has(key)) {
        labels.set(key, entry.process.trim());
      }
    }
    return [...labels.values()].sort((a, b) => a.localeCompare(b));
  }

  private async loadLatestDecisions(programId: string) {
    const rows = await this.decisionRepository.find({
      where: { auditProgramId: programId },
      order: { decidedAt: 'DESC', createdAt: 'DESC' },
    });
    const map = new Map<string, AuditFrequencyDecision>();
    for (const row of rows) {
      const key =
        row.subjectType === AuditFrequencySubjectType.SITE
          ? `site:${row.siteId}`
          : `process:${processRowKey(row.processName ?? '')}`;
      if (!map.has(key)) {
        map.set(key, row);
      }
    }
    return map;
  }

  async recordFrequencyDecision(
    programId: string,
    dto: RecordAuditFrequencyDecisionDto,
    decidedBy: string,
  ) {
    await this.getProgramOrThrow(programId);
    const suggestions = await this.getFrequencySuggestions(programId);

    const match =
      dto.subjectType === 'site'
        ? suggestions.sites.find((s) => s.siteId === dto.siteId)
        : suggestions.processes.find(
            (p) => processRowKey(p.processName ?? '') === processRowKey(dto.processName ?? ''),
          );

    if (!match) {
      throw new BadRequestException(auditHttpError('AUDIT_112'));
    }

    if (dto.subjectType === 'site' && !dto.siteId) {
      throw new BadRequestException(auditHttpError('AUDIT_113'));
    }
    if (dto.subjectType === 'process' && !dto.processName?.trim()) {
      throw new BadRequestException(auditHttpError('AUDIT_114'));
    }

    const suggested = match.suggestedIntervalMonths;
    const score = match.score;
    const signalsSnapshot = match.signals;

    let intervalMonths = suggested;
    let kind = AuditFrequencyDecisionKind.ACCEPTED;
    let reason: string | null = null;

    if (dto.decision === 'overridden') {
      if (!dto.reason?.trim()) {
        throw new BadRequestException(auditHttpError('AUDIT_115'));
      }
      if (dto.intervalMonths == null) {
        throw new BadRequestException(auditHttpError('AUDIT_116'));
      }
      if (dto.intervalMonths < 1 || dto.intervalMonths > 60) {
        throw new BadRequestException(auditHttpError('AUDIT_117'));
      }
      kind = AuditFrequencyDecisionKind.OVERRIDDEN;
      intervalMonths = dto.intervalMonths;
      reason = dto.reason.trim();
    } else if (dto.decision === 'accepted') {
      intervalMonths = suggested;
    } else {
      throw new BadRequestException(auditHttpError('AUDIT_118'));
    }

    const now = Date.now();
    const row = this.decisionRepository.create({
      auditProgramId: programId,
      subjectType:
        dto.subjectType === 'site'
          ? AuditFrequencySubjectType.SITE
          : AuditFrequencySubjectType.PROCESS,
      siteId: dto.subjectType === 'site' ? dto.siteId! : null,
      processName:
        dto.subjectType === 'process' ? dto.processName!.trim() : null,
      score,
      suggestedIntervalMonths: suggested,
      signals: signalsSnapshot as unknown as Record<string, unknown>,
      decision: kind,
      intervalMonths,
      reason,
      decidedBy,
      decidedAt: now,
      createdAt: now,
    });
    const saved = await this.decisionRepository.save(row);
    const latest = await this.loadLatestDecisions(programId);
    return {
      decision: this.decisionToView(saved),
    };
  }

  decisionToView(row: AuditFrequencyDecision) {
    return {
      id: row.id,
      subjectType: row.subjectType,
      siteId: row.siteId,
      processName: row.processName,
      score: row.score,
      suggestedIntervalMonths: row.suggestedIntervalMonths,
      signals: row.signals,
      decision: row.decision,
      intervalMonths: row.intervalMonths,
      reason: row.reason,
      decidedBy: row.decidedBy,
      decidedAt: row.decidedAt,
    };
  }
}