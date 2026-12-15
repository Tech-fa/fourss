import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { EmailType } from '../common/dto';
import { QueuePublisher } from '../queue/queue.publisher';
import { PermissionService } from '../permissions/permission.service';
import { psychosocialSurveysPermission } from '../permissions/permissions';
import { UserNotificationService } from '../notification/user-notification.service';
import { User } from '../user/user.entity';
import { TeamMember } from '../teams/team-member.entity';
import {
  CreatePsySurveyDto,
  CreatePsyTemplateDto,
  SubmitPsyResponseDto,
  UpdatePsySurveyDto,
  UpdatePsyTemplateDto,
} from './dtos';
import {
  audienceSiteId,
  audienceTeamId,
  PSY_AUDIENCE_NONE,
  PSY_AUDIENCE_NO_SITE,
  PsySurveyAudience,
} from './entities/psy-survey-audience.entity';
import { PsyDimension } from './entities/psy-dimension.entity';
import { PsyQuestion } from './entities/psy-question.entity';
import { PsySurveyTemplate } from './entities/psy-survey-template.entity';
import { PsySurvey, PsySurveyStatus } from './entities/psy-survey.entity';
import { PsySurveyInvitation } from './entities/psy-survey-invitation.entity';
import { PsySurveyResponse } from './entities/psy-survey-response.entity';
import { PsySurveyAnswer } from './entities/psy-survey-answer.entity';
import { PsySurveySignal } from './entities/psy-survey-signal.entity';
import { RiskAssessmentSurveySignal } from './entities/risk-assessment-survey-signal.entity';
import {
  psyError,
  psyForbidden,
  psyNotFound,
} from './psychosocial-survey.errors';
import {
  computeSurveyResults,
  signalsFromResults,
} from './psychosocial-survey.compute';
import { RiskAssessment } from '../risk/entities/risk-assessment.entity';

type AuthUser = { id: string; teamIds?: number[] };

@Injectable()
export class PsychosocialSurveyService {
  private readonly logger = new Logger(PsychosocialSurveyService.name);

  constructor(
    @InjectRepository(PsySurveyTemplate)
    private readonly templateRepo: Repository<PsySurveyTemplate>,
    @InjectRepository(PsyDimension)
    private readonly dimensionRepo: Repository<PsyDimension>,
    @InjectRepository(PsyQuestion)
    private readonly questionRepo: Repository<PsyQuestion>,
    @InjectRepository(PsySurvey)
    private readonly surveyRepo: Repository<PsySurvey>,
    @InjectRepository(PsySurveyAudience)
    private readonly audienceRepo: Repository<PsySurveyAudience>,
    @InjectRepository(PsySurveyInvitation)
    private readonly invitationRepo: Repository<PsySurveyInvitation>,
    @InjectRepository(PsySurveyResponse)
    private readonly responseRepo: Repository<PsySurveyResponse>,
    @InjectRepository(PsySurveyAnswer)
    private readonly answerRepo: Repository<PsySurveyAnswer>,
    @InjectRepository(PsySurveySignal)
    private readonly signalRepo: Repository<PsySurveySignal>,
    @InjectRepository(RiskAssessmentSurveySignal)
    private readonly linkRepo: Repository<RiskAssessmentSurveySignal>,
    @InjectRepository(TeamMember)
    private readonly teamMemberRepo: Repository<TeamMember>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(RiskAssessment)
    private readonly assessmentRepo: Repository<RiskAssessment>,
    private readonly dataSource: DataSource,
    private readonly permissionService: PermissionService,
    private readonly queuePublisher: QueuePublisher,
    private readonly userNotificationService: UserNotificationService,
  ) {}

  private now() {
    return Date.now();
  }

  private todayDate(): string {
    return new Date().toISOString().slice(0, 10);
  }

  async listTemplates() {
    return this.templateRepo.find({
      where: { deleted: false },
      order: { createdAt: 'DESC' },
    });
  }

  async getTemplate(id: string) {
    const tpl = await this.templateRepo.findOne({
      where: { id, deleted: false },
      relations: ['dimensions', 'dimensions.questions', 'dimensions.hazardType'],
    });
    if (!tpl) throw psyNotFound('PSY_001');
    tpl.dimensions.sort((a, b) => a.sortOrder - b.sortOrder);
    for (const d of tpl.dimensions) {
      d.questions.sort((a, b) => a.sortOrder - b.sortOrder);
    }
    return tpl;
  }

  async createTemplate(dto: CreatePsyTemplateDto, user: AuthUser) {
    const id = uuidv4();
    const now = this.now();
    await this.dataSource.transaction(async (manager) => {
      await manager.save(PsySurveyTemplate, {
        id,
        name: dto.name,
        description: dto.description ?? null,
        createdById: user.id,
        createdAt: now,
        updatedAt: now,
        deleted: false,
      });
      await this.saveDimensions(manager, id, dto.dimensions);
    });
    return this.getTemplate(id);
  }

  async updateTemplate(id: string, dto: UpdatePsyTemplateDto, user: AuthUser) {
    const inUse = await this.surveyRepo.count({
      where: { templateId: id, deleted: false },
    });
    if (inUse > 0) throw psyError('PSY_002');
    const tpl = await this.templateRepo.findOne({ where: { id, deleted: false } });
    if (!tpl) throw psyNotFound('PSY_001');
    const now = this.now();
    await this.dataSource.transaction(async (manager) => {
      await manager.update(PsySurveyTemplate, id, {
        name: dto.name,
        description: dto.description ?? null,
        updatedAt: now,
      });
      await manager.delete(PsyQuestion, {
        dimensionId: In(
          (
            await manager.find(PsyDimension, { where: { templateId: id } })
          ).map((d) => d.id),
        ),
      });
      await manager.delete(PsyDimension, { templateId: id });
      await this.saveDimensions(manager, id, dto.dimensions);
    });
    return this.getTemplate(id);
  }

  async deleteTemplate(id: string) {
    const inUse = await this.surveyRepo.count({
      where: { templateId: id, deleted: false },
    });
    if (inUse > 0) throw psyError('PSY_002');
    const tpl = await this.templateRepo.findOne({ where: { id, deleted: false } });
    if (!tpl) throw psyNotFound('PSY_001');
    await this.templateRepo.update(id, { deleted: true, updatedAt: this.now() });
    return { id };
  }

  async copyTemplate(id: string, user: AuthUser) {
    const source = await this.getTemplate(id);
    return this.createTemplate(
      {
        name: `${source.name} (copy)`,
        description: source.description ?? undefined,
        dimensions: source.dimensions.map((d) => ({
          code: d.code,
          name: d.name,
          hazardTypeId: d.hazardTypeId,
          adverseThreshold: Number(d.adverseThreshold),
          sortOrder: d.sortOrder,
          questions: d.questions.map((q) => ({
            code: q.code,
            text: q.text,
            reverse: q.reverse,
            sortOrder: q.sortOrder,
          })),
        })),
      },
      user,
    );
  }

  private async saveDimensions(manager: any, templateId: string, dimensions: CreatePsyTemplateDto['dimensions']) {
    let sort = 0;
    for (const dim of dimensions) {
      const dimId = uuidv4();
      await manager.save(PsyDimension, {
        id: dimId,
        templateId,
        code: dim.code,
        name: dim.name,
        hazardTypeId: dim.hazardTypeId,
        adverseThreshold: String(dim.adverseThreshold),
        sortOrder: dim.sortOrder ?? sort++,
      });
      let qSort = 0;
      for (const q of dim.questions) {
        await manager.save(PsyQuestion, {
          id: uuidv4(),
          dimensionId: dimId,
          code: q.code,
          text: q.text,
          reverse: q.reverse,
          sortOrder: q.sortOrder ?? qSort++,
        });
      }
    }
  }

  async listSurveys(user: AuthUser) {
    return this.surveyRepo.find({
      where: { deleted: false },
      order: { createdAt: 'DESC' },
      relations: ['audiences'],
    });
  }

  async getSurvey(id: string) {
    const survey = await this.surveyRepo.findOne({
      where: { id, deleted: false },
      relations: ['audiences', 'template'],
    });
    if (!survey) throw psyNotFound('PSY_003');
    return survey;
  }

  async createSurvey(dto: CreatePsySurveyDto, user: AuthUser) {
    this.validateAudiences(dto.audiences);
    const template = await this.templateRepo.findOne({
      where: { id: dto.templateId, deleted: false },
    });
    if (!template) throw psyNotFound('PSY_001');
    const id = uuidv4();
    const now = this.now();
    await this.dataSource.transaction(async (manager) => {
      await manager.save(PsySurvey, {
        id,
        templateId: dto.templateId,
        title: dto.title,
        opensAt: dto.opensAt,
        closesAt: dto.closesAt,
        status: 'draft' as PsySurveyStatus,
        minGroupSize: dto.minGroupSize ?? 5,
        createdById: user.id,
        createdAt: now,
        updatedAt: now,
        deleted: false,
      });
      for (const a of dto.audiences) {
        await manager.save(PsySurveyAudience, {
          surveyId: id,
          teamId: audienceTeamId(a.teamId),
          siteId: audienceSiteId(a.siteId),
        });
      }
    });
    return this.getSurvey(id);
  }

  async updateSurvey(id: string, dto: UpdatePsySurveyDto, user: AuthUser) {
    const survey = await this.getSurvey(id);
    if (survey.status !== 'draft') throw psyError('PSY_004');
    this.validateAudiences(dto.audiences);
    const now = this.now();
    await this.dataSource.transaction(async (manager) => {
      await manager.update(PsySurvey, id, {
        templateId: dto.templateId,
        title: dto.title,
        opensAt: dto.opensAt,
        closesAt: dto.closesAt,
        minGroupSize: dto.minGroupSize ?? 5,
        updatedAt: now,
      });
      await manager.delete(PsySurveyAudience, { surveyId: id });
      for (const a of dto.audiences) {
        await manager.save(PsySurveyAudience, {
          surveyId: id,
          teamId: audienceTeamId(a.teamId),
          siteId: audienceSiteId(a.siteId),
        });
      }
    });
    return this.getSurvey(id);
  }

  async deleteSurvey(id: string) {
    const survey = await this.getSurvey(id);
    if (survey.status === 'open') throw psyError('PSY_004');
    await this.surveyRepo.update(id, { deleted: true, updatedAt: this.now() });
    return { id };
  }

  private validateAudiences(audiences: CreatePsySurveyDto['audiences']) {
    for (const a of audiences) {
      const team = audienceTeamId(a.teamId);
      const site = audienceSiteId(a.siteId);
      if (team === PSY_AUDIENCE_NONE && site === PSY_AUDIENCE_NO_SITE) {
        throw psyError('PSY_005');
      }
    }
  }

  async openSurvey(id: string, user: AuthUser) {
    const survey = await this.getSurvey(id);
    if (survey.status !== 'draft') throw psyError('PSY_004');
    const audiences = await this.audienceRepo.find({ where: { surveyId: id } });
    const userIds = await this.resolveAudienceUserIds(audiences);
    const now = this.now();
    await this.surveyRepo.update(id, {
      status: 'open',
      updatedAt: now,
    });
    const invitations: PsySurveyInvitation[] = [];
    for (const userId of userIds) {
      invitations.push({
        id: uuidv4(),
        surveyId: id,
        userId,
        responded: false,
        respondedAt: null,
      } as PsySurveyInvitation);
    }
    if (invitations.length) {
      await this.invitationRepo.save(invitations);
    }
    for (const inv of invitations) {
      await this.userNotificationService.create(inv.userId, {
        link: `surveys/${id}/respond`,
        message: `You are invited to an anonymous survey: ${survey.title}`,
        title: survey.title,
        subject: psychosocialSurveysPermission.subject,
        label: psychosocialSurveysPermission.label,
      });
    }
    this.queuePublisher.sendSurveyEmails({ surveyId: id });
    return this.getSurvey(id);
  }

  async sendSurveyInviteEmails(surveyId: string) {
    const survey = await this.surveyRepo.findOne({ where: { id: surveyId } });
    if (!survey) return;
    const invitations = await this.invitationRepo.find({
      where: { surveyId },
      relations: ['user'],
    });
    for (const inv of invitations) {
      const u = inv.user ?? (await this.userRepo.findOne({ where: { id: inv.userId } }));
      if (!u?.email) continue;
      this.queuePublisher.sendEmail({
        to: u.email,
        type: EmailType.NOTIFICATION,
        subject: survey.title,
        replaceString: {
          name: `${u.fname} ${u.lname}`,
          message: `You are invited to complete the anonymous survey "${survey.title}".`,
          link: `${process.env.FRONTEND_URL}/surveys/${surveyId}/respond`,
        },
      });
    }
  }

  private async resolveAudienceUserIds(audiences: PsySurveyAudience[]): Promise<string[]> {
    const ids = new Set<string>();
    const teamIds = audiences
      .map((a) => a.teamId)
      .filter((t) => t > PSY_AUDIENCE_NONE);
    const siteIds = audiences
      .map((a) => a.siteId)
      .filter((s) => s && s !== PSY_AUDIENCE_NO_SITE);
    if (teamIds.length) {
      const members = await this.teamMemberRepo.find({
        where: { teamId: In(teamIds) },
        relations: ['user'],
      });
      for (const m of members) {
        if (m.user?.isActive && !m.user.deleted) ids.add(m.user.id);
      }
    }
    if (siteIds.length) {
      const users = await this.userRepo.find({
        where: { primarySiteId: In(siteIds), isActive: true, deleted: false },
      });
      for (const u of users) ids.add(u.id);
    }
    return [...ids];
  }

  async closeSurvey(id: string, _user?: AuthUser) {
    const survey = await this.getSurvey(id);
    if (survey.status !== 'open') throw psyError('PSY_004');
    await this.finalizeClose(id);
    return this.getSurvey(id);
  }

  async closeDueSurveys(now = this.now()) {
    const due = await this.surveyRepo.find({
      where: { status: 'open', deleted: false },
    });
    let closed = 0;
    for (const s of due) {
      if (s.closesAt <= now) {
        await this.finalizeClose(s.id);
        closed++;
      }
    }
    return closed;
  }

  private async finalizeClose(surveyId: string) {
    const survey = await this.getSurvey(surveyId);
    const template = await this.getTemplate(survey.templateId);
    const dimensions = template.dimensions;
    const questions = dimensions.flatMap((d) => d.questions);
    const responses = await this.responseRepo.find({ where: { surveyId } });
    const answers = responses.length
      ? await this.answerRepo.find({
          where: { responseId: In(responses.map((r) => r.id)) },
        })
      : [];
    const now = this.now();
    await this.signalRepo.delete({ surveyId });
    for (const groupBy of ['site', 'team'] as const) {
      const results = computeSurveyResults({
        dimensions,
        questions,
        answers,
        responses,
        groupBy,
        minGroupSize: survey.minGroupSize,
      });
      const rawSignals = signalsFromResults({
        surveyId,
        dimensions,
        groups: results.groups,
        createdAt: now,
      });
      for (const sig of rawSignals) {
        await this.signalRepo.save({
          ...sig,
          id: uuidv4(),
        });
      }
    }
    await this.surveyRepo.update(surveyId, {
      status: 'closed',
      updatedAt: now,
    });
  }

  async getResults(surveyId: string, groupBy: 'site' | 'team', user: AuthUser) {
    const survey = await this.getSurvey(surveyId);
  if (survey.status !== 'closed') throw psyError('PSY_004');
    await this.assertResultsAccess(surveyId, user);
    const template = await this.getTemplate(survey.templateId);
    const dimensions = template.dimensions;
    const questions = dimensions.flatMap((d) => d.questions);
    const responses = await this.responseRepo.find({ where: { surveyId } });
    const answers = responses.length
      ? await this.answerRepo.find({
          where: { responseId: In(responses.map((r) => r.id)) },
        })
      : [];
    return computeSurveyResults({
      dimensions,
      questions,
      answers,
      responses,
      groupBy,
      minGroupSize: survey.minGroupSize,
    });
  }

  private async audienceTeamIds(surveyId: string): Promise<number[]> {
    const rows = await this.audienceRepo.find({ where: { surveyId } });
    return rows
      .map((r) => r.teamId)
      .filter((t) => t > PSY_AUDIENCE_NONE);
  }

  private async assertResultsAccess(surveyId: string, user: AuthUser) {
    const audienceTeams = await this.audienceTeamIds(surveyId);
    const access = await this.permissionService.hasPermissions(
      user,
      psychosocialSurveysPermission.subject,
      ['read'],
    );
    if (
      access.hasPermission &&
      access.teamIds.some((t) => audienceTeams.includes(t))
    ) {
      return;
    }
    throw psyForbidden('PSY_012');
  }

  async listSignals(query: {
    hazardTypeId?: string;
    teamId?: number;
    siteId?: string;
  }) {
    const qb = this.signalRepo
      .createQueryBuilder('s')
      .leftJoinAndSelect('s.survey', 'survey')
      .leftJoinAndSelect('s.dimension', 'dimension')
      .leftJoinAndSelect('s.hazardType', 'hazardType')
      .orderBy('s.createdAt', 'DESC');
    if (query.hazardTypeId) {
      qb.andWhere('s.hazard_type_id = :hazardTypeId', {
        hazardTypeId: query.hazardTypeId,
      });
    }
    if (query.teamId) {
      qb.andWhere(
        '(s.team_id = :teamId OR (s.group_kind = :teamKind AND s.team_id = :teamId))',
        { teamId: query.teamId, teamKind: 'team' },
      );
    }
    if (query.siteId) {
      qb.andWhere('s.site_id = :siteId', { siteId: query.siteId });
    }
    return qb.getMany();
  }

  async getMySurveys(userId: string) {
    return this.invitationRepo.find({
      where: { userId, responded: false },
      relations: ['survey', 'survey.template'],
    });
  }

  async getSurveyQuestions(surveyId: string, userId: string) {
    await this.assertOpenInvitation(surveyId, userId);
    const survey = await this.getSurvey(surveyId);
    const template = await this.getTemplate(survey.templateId);
    const audienceTeams = await this.audienceTeamIds(surveyId);
    const userTeams = await this.teamMemberRepo.find({ where: { userId } });
    const eligible = userTeams
      .map((m) => m.teamId)
      .filter((t) => audienceTeams.includes(t));
    return {
      surveyId,
      title: survey.title,
      dimensions: template.dimensions.map((d) => ({
        id: d.id,
        code: d.code,
        name: d.name,
        questions: d.questions.map((q) => ({
          id: q.id,
          code: q.code,
          reverse: q.reverse,
        })),
      })),
      teamChoiceRequired: eligible.length > 1,
      eligibleTeamIds: eligible,
    };
  }

  private async assertOpenInvitation(surveyId: string, userId: string) {
    const survey = await this.getSurvey(surveyId);
    if (survey.status !== 'open') throw psyError('PSY_009');
    const inv = await this.invitationRepo.findOne({
      where: { surveyId, userId },
    });
    if (!inv) throw psyError('PSY_007');
    if (inv.responded) throw psyError('PSY_008');
    return inv;
  }

  async submitResponse(
    surveyId: string,
    userId: string,
    dto: SubmitPsyResponseDto,
  ) {
    await this.assertOpenInvitation(surveyId, userId);
    const survey = await this.getSurvey(surveyId);
    const template = await this.getTemplate(survey.templateId);
    const questionIds = new Set(
      template.dimensions.flatMap((d) => d.questions.map((q) => q.id)),
    );
    if (
      dto.answers.length !== questionIds.size ||
      dto.answers.some((a) => !questionIds.has(a.questionId))
    ) {
      throw psyError('PSY_010');
    }
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw psyError('PSY_007');
    const audienceTeams = await this.audienceTeamIds(surveyId);
    const memberships = await this.teamMemberRepo.find({ where: { userId } });
    const eligible = memberships
      .map((m) => m.teamId)
      .filter((t) => audienceTeams.includes(t));
    let teamId: number | null = null;
    if (eligible.length === 1) teamId = eligible[0];
    else if (eligible.length > 1) {
      if (!dto.teamId || !eligible.includes(dto.teamId)) {
        throw psyError('PSY_011');
      }
      teamId = dto.teamId;
    } else if (audienceTeams.length === 0) {
      teamId = null;
    } else {
      throw psyError('PSY_011');
    }
    const siteId = user.primarySiteId ?? null;
    const responseId = uuidv4();
    const submittedOn = this.todayDate();
    const now = this.now();
    await this.dataSource.transaction(async (manager) => {
      await manager.update(
        PsySurveyInvitation,
        { surveyId, userId },
        { responded: true, respondedAt: now },
      );
      await manager.save(PsySurveyResponse, {
        id: responseId,
        surveyId,
        siteId,
        teamId,
        submittedOn,
      });
      for (const a of dto.answers) {
        await manager.save(PsySurveyAnswer, {
          responseId,
          questionId: a.questionId,
          value: a.value,
        });
      }
    });
    return { id: responseId, submittedOn };
  }

  async linkSignalToAssessment(
    assessmentId: string,
    signalId: string,
    user: AuthUser,
  ) {
    const assessment = await this.assessmentRepo.findOne({
      where: { id: assessmentId, deleted: false },
    });
    if (!assessment) throw psyNotFound('PSY_014');
    const access = await this.permissionService.hasPermissions(
      user,
      'risk_assessments',
      ['update'],
    );
    if (!access.hasPermission || !access.teamIds.includes(assessment.teamId)) {
      throw psyForbidden('PSY_014');
    }
    const signal = await this.signalRepo.findOne({ where: { id: signalId } });
    if (!signal) throw psyNotFound('PSY_013');
    await this.linkRepo.save({
      riskAssessmentId: assessmentId,
      signalId,
      linkedById: user.id,
      linkedAt: this.now(),
    });
    return { riskAssessmentId: assessmentId, signalId };
  }

  async unlinkSignalFromAssessment(
    assessmentId: string,
    signalId: string,
    user: AuthUser,
  ) {
    const assessment = await this.assessmentRepo.findOne({
      where: { id: assessmentId, deleted: false },
    });
    if (!assessment) throw psyNotFound('PSY_014');
    const access = await this.permissionService.hasPermissions(
      user,
      'risk_assessments',
      ['update'],
    );
    if (!access.hasPermission || !access.teamIds.includes(assessment.teamId)) {
      throw psyForbidden('PSY_014');
    }
    await this.linkRepo.delete({ riskAssessmentId: assessmentId, signalId });
    return { riskAssessmentId: assessmentId, signalId };
  }

  async listAssessmentSurveySignals(assessmentId: string) {
    return this.linkRepo.find({
      where: { riskAssessmentId: assessmentId },
      relations: ['signal', 'signal.survey', 'signal.dimension', 'signal.hazardType'],
    });
  }

  async listAssessmentInputSignals(assessment: RiskAssessment) {
    const hazardLinks = assessment.hazardLinks ?? [];
    const hazardTypeIds = new Set<string>();
    for (const link of hazardLinks) {
      if (link.hazard?.hazardTypeId) {
        hazardTypeIds.add(link.hazard.hazardTypeId);
      }
    }
    const qb = this.signalRepo.createQueryBuilder('s');
    if (hazardTypeIds.size) {
      qb.andWhere('s.hazard_type_id IN (:...hazardTypeIds)', {
        hazardTypeIds: [...hazardTypeIds],
      });
    }
    qb.andWhere(
      '(s.site_id = :siteId OR s.team_id = :teamId OR (s.group_kind = :teamKind AND s.team_id = :teamId))',
      {
        siteId: assessment.siteId ?? '__none__',
        teamId: assessment.teamId,
        teamKind: 'team',
      },
    );
    return qb.getMany();
  }
}