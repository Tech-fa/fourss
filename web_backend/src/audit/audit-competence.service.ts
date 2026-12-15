import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { UploadPolicy } from '../common/upload-policy';
import { LocalFileService } from '../common/local-file.service';
import { UserRequest } from '../permissions/dto';
import { TeamMember } from '../teams/team-member.entity';
import { auditHttpError } from './audit.errors';
import {
  isCompetentLead,
  type CompetenceRecordKind,
  type EvaluationResult,
} from './competence';
import { File } from '../common/file.entity';
import { AuditSettings } from './entities/audit-settings.entity';
import { AuditorCompetenceRecord } from './entities/auditor-competence-record.entity';
import { AuditPersonnel } from './entities/audit-personnel.entity';
import { AuditRole } from './entities/audit-role.entity';
import { AuditTeamMember } from './entities/audit-team-member.entity';
import { AuditInstanceStatus } from './entities/audit-instance.entity';
import type {
  CreateAuditorCompetenceRecordDto,
  UpdateAuditorCompetenceRecordDto,
  UpdateAuditSettingsDto,
} from './dtos';

const PERFORMED_STATUSES = [
  AuditInstanceStatus.COMPLETED,
  AuditInstanceStatus.REPORT_ISSUED,
  AuditInstanceStatus.FOLLOW_UP,
  AuditInstanceStatus.CLOSED,
];

@Injectable()
export class AuditCompetenceService {
  constructor(
    @InjectRepository(AuditorCompetenceRecord)
    private readonly recordRepository: Repository<AuditorCompetenceRecord>,
    @InjectRepository(AuditSettings)
    private readonly settingsRepository: Repository<AuditSettings>,
    @InjectRepository(AuditPersonnel)
    private readonly personnelRepository: Repository<AuditPersonnel>,
    @InjectRepository(AuditTeamMember)
    private readonly teamMemberRepository: Repository<AuditTeamMember>,
    @InjectRepository(AuditRole)
    private readonly roleRepository: Repository<AuditRole>,
    @InjectRepository(TeamMember)
    private readonly orgTeamMemberRepository: Repository<TeamMember>,
    private readonly fileService: LocalFileService,
    @InjectRepository(File)
    private readonly fileRepository: Repository<File>,
  ) {}

  async ensureSettingsRow(): Promise<AuditSettings> {
    let row = await this.settingsRepository.findOne({ where: { id: 1 } });
    if (!row) {
      row = this.settingsRepository.create({
        id: 1,
        leadRequiresCompetence: true,
        updatedAt: Date.now(),
      });
      await this.settingsRepository.save(row);
    }
    return row;
  }

  async getAuditSettings(): Promise<{
    leadRequiresCompetence: boolean;
    updatedAt: number;
  }> {
    const row = await this.ensureSettingsRow();
    return {
      leadRequiresCompetence: row.leadRequiresCompetence,
      updatedAt: row.updatedAt,
    };
  }

  async updateAuditSettings(
    dto: UpdateAuditSettingsDto,
    user: UserRequest,
  ): Promise<{ leadRequiresCompetence: boolean; updatedAt: number }> {
    const row = await this.ensureSettingsRow();
    if (dto.leadRequiresCompetence !== undefined) {
      row.leadRequiresCompetence = dto.leadRequiresCompetence;
    }
    row.updatedById = user.id;
    row.updatedAt = Date.now();
    await this.settingsRepository.save(row);
    return {
      leadRequiresCompetence: row.leadRequiresCompetence,
      updatedAt: row.updatedAt,
    };
  }

  async leadRequiresCompetence(): Promise<boolean> {
    const row = await this.ensureSettingsRow();
    return row.leadRequiresCompetence;
  }

  async loadCompetenceByPersonnelIds(
    personnelIds: string[],
  ): Promise<Map<string, AuditorCompetenceRecord[]>> {
    if (!personnelIds.length) return new Map();
    const records = await this.recordRepository.find({
      where: { auditPersonnelId: In(personnelIds), deleted: false },
    });
    const map = new Map<string, AuditorCompetenceRecord[]>();
    for (const id of personnelIds) {
      map.set(id, []);
    }
    for (const record of records) {
      map.get(record.auditPersonnelId)?.push(record);
    }
    return map;
  }

  async teamIdsForUsers(userIds: string[]): Promise<Map<string, number[]>> {
    const map = new Map<string, number[]>();
    if (!userIds.length) return map;
    const rows = await this.orgTeamMemberRepository.find({
      where: { userId: In(userIds) },
    });
    for (const userId of userIds) {
      map.set(userId, []);
    }
    for (const row of rows) {
      map.get(row.userId)?.push(row.teamId);
    }
    return map;
  }

  async buildTeamMemberPlan(
    members: Array<{ auditPersonnel: { id: string }; auditRole: { id: string } }>,
  ) {
    const personnelIds = members.map((m) => m.auditPersonnel.id);
    const roleIds = members.map((m) => m.auditRole.id);
    const personnels = await this.personnelRepository.find({
      where: { id: In(personnelIds) },
    });
    const roles = await this.roleRepository.find({ where: { id: In(roleIds) } });
    const personnelById = new Map(personnels.map((p) => [p.id, p]));
    const roleById = new Map(roles.map((r) => [r.id, r]));
    const userIds = personnels
      .map((p) => p.userId)
      .filter((id): id is string => Boolean(id));
    const teamIdsByUser = await this.teamIdsForUsers(userIds);
    return members.map((member) => {
      const personnel = personnelById.get(member.auditPersonnel.id);
      const role = roleById.get(member.auditRole.id);
      const userId = personnel?.userId ?? null;
      return {
        auditPersonnelId: member.auditPersonnel.id,
        auditRoleId: member.auditRole.id,
        userId,
        personnelTeamIds: userId ? (teamIdsByUser.get(userId) ?? []) : [],
        roleIsLead: Boolean(role?.isLead),
      };
    });
  }

  async getPersonnelCompetence(personnelId: string) {
    const personnel = await this.personnelRepository.findOne({
      where: { id: personnelId, deleted: false },
    });
    if (!personnel) {
      throw new NotFoundException(auditHttpError('AUDIT_017'));
    }
    const records = await this.recordRepository.find({
      where: { auditPersonnelId: personnelId, deleted: false },
      relations: ['file', 'evaluatorUser', 'auditInstance'],
      order: { issuedOn: 'DESC', createdAt: 'DESC' },
    });
    const memberships = await this.teamMemberRepository
      .createQueryBuilder('tm')
      .leftJoinAndSelect('tm.auditInstance', 'instance')
      .leftJoinAndSelect('tm.auditRole', 'role')
      .where('tm.auditPersonnelId = :personnelId', { personnelId })
      .andWhere('instance.deleted = :deleted', { deleted: false })
      .andWhere('instance.status IN (:...statuses)', {
        statuses: PERFORMED_STATUSES,
      })
      .getMany();
    const now = Date.now();
    return {
      records: records.map((r) => this.formatRecord(r)),
      auditsPerformed: memberships.map((m) => ({
        auditInstanceId: m.auditInstanceId,
        auditId: m.auditInstance?.auditId ?? null,
        status: m.auditInstance?.status ?? null,
        startDate: m.auditInstance?.startDate ?? null,
        roleId: m.auditRoleId,
        roleName: m.auditRole?.name ?? null,
      })),
      competentAsLead: isCompetentLead(records, now),
    };
  }

  async createCompetenceRecord(
    personnelId: string,
    dto: CreateAuditorCompetenceRecordDto,
    user: UserRequest,
    file?: Express.Multer.File,
  ) {
    await this.assertPersonnel(personnelId);
    this.validateRecordDto(dto);
    const now = Date.now();
    let fileId: string | null = null;
    if (file) {
      fileId = await this.saveCompetenceFile(file, user.id);
    } else if (dto.fileId) {
      fileId = dto.fileId;
    }
    const record = this.recordRepository.create({
      id: uuidv4(),
      auditPersonnelId: personnelId,
      kind: dto.kind as CompetenceRecordKind,
      title: dto.title.trim(),
      provider: dto.provider?.trim() || null,
      issuedOn: dto.issuedOn ?? null,
      expiresOn: dto.expiresOn ?? null,
      result:
        dto.kind === 'evaluation'
          ? (dto.result as EvaluationResult)
          : null,
      evaluatorUserId: dto.evaluatorUserId ?? null,
      auditInstanceId: dto.auditInstanceId ?? null,
      notes: dto.notes ?? null,
      fileId,
      createdById: user.id,
      createdAt: now,
      updatedAt: now,
      deleted: false,
    });
    await this.recordRepository.save(record);
    return this.formatRecord(
      await this.recordRepository.findOneOrFail({
        where: { id: record.id },
        relations: ['file'],
      }),
    );
  }

  async updateCompetenceRecord(
    personnelId: string,
    recordId: string,
    dto: UpdateAuditorCompetenceRecordDto,
    user: UserRequest,
    file?: Express.Multer.File,
  ) {
    const record = await this.recordRepository.findOne({
      where: { id: recordId, auditPersonnelId: personnelId, deleted: false },
    });
    if (!record) {
      throw new NotFoundException(auditHttpError('AUDIT_124'));
    }
    if (dto.title !== undefined) {
      if (!dto.title.trim()) {
        throw new BadRequestException(auditHttpError('AUDIT_128'));
      }
      record.title = dto.title.trim();
    }
    if (dto.kind !== undefined) record.kind = dto.kind as CompetenceRecordKind;
    if (dto.provider !== undefined) record.provider = dto.provider?.trim() || null;
    if (dto.issuedOn !== undefined) record.issuedOn = dto.issuedOn;
    if (dto.expiresOn !== undefined) record.expiresOn = dto.expiresOn;
    if (dto.notes !== undefined) record.notes = dto.notes;
    if (dto.evaluatorUserId !== undefined) {
      record.evaluatorUserId = dto.evaluatorUserId;
    }
    if (dto.auditInstanceId !== undefined) {
      record.auditInstanceId = dto.auditInstanceId;
    }
    if (dto.result !== undefined) {
      record.result = dto.result as EvaluationResult;
    }
    if (record.kind === 'evaluation' && !record.result) {
      throw new BadRequestException(auditHttpError('AUDIT_125'));
    }
    if (file) {
      record.fileId = await this.saveCompetenceFile(file, user.id);
    } else if (dto.fileId !== undefined) {
      record.fileId = dto.fileId;
    }
    record.updatedAt = Date.now();
    await this.recordRepository.save(record);
    return this.formatRecord(
      await this.recordRepository.findOneOrFail({
        where: { id: record.id },
        relations: ['file'],
      }),
    );
  }

  async deleteCompetenceRecord(personnelId: string, recordId: string) {
    const record = await this.recordRepository.findOne({
      where: { id: recordId, auditPersonnelId: personnelId, deleted: false },
    });
    if (!record) {
      throw new NotFoundException(auditHttpError('AUDIT_124'));
    }
    record.deleted = true;
    record.updatedAt = Date.now();
    await this.recordRepository.save(record);
    return { id: recordId };
  }

  private async assertPersonnel(personnelId: string) {
    const personnel = await this.personnelRepository.findOne({
      where: { id: personnelId, deleted: false },
    });
    if (!personnel) {
      throw new NotFoundException(auditHttpError('AUDIT_017'));
    }
  }

  private validateRecordDto(dto: {
    kind: string;
    title: string;
    result?: string | null;
  }) {
    const kinds = [
      'training',
      'lead_auditor_certificate',
      'auditor_certificate',
      'evaluation',
    ];
    if (!kinds.includes(dto.kind)) {
      throw new BadRequestException(auditHttpError('AUDIT_126'));
    }
    if (!dto.title?.trim()) {
      throw new BadRequestException(auditHttpError('AUDIT_128'));
    }
    if (dto.kind === 'evaluation' && !dto.result) {
      throw new BadRequestException(auditHttpError('AUDIT_125'));
    }
  }

  private async saveCompetenceFile(
    file: Express.Multer.File,
    userId: string,
  ): Promise<string> {
    try {
      await UploadPolicy.check({
        originalName: file.originalname,
        declaredMime: file.mimetype,
        bytes: file.buffer,
      });
    } catch {
      throw new BadRequestException(auditHttpError('AUDIT_127'));
    }
    const fileUrl = await this.fileService.uploadFile(file);
    const stored = await this.fileRepository.findOne({ where: { fileUrl } });
    if (!stored) {
      throw new BadRequestException(auditHttpError('AUDIT_127'));
    }
    return stored.id;
  }

  private formatRecord(record: AuditorCompetenceRecord) {
    return {
      id: record.id,
      kind: record.kind,
      title: record.title,
      provider: record.provider,
      issuedOn: record.issuedOn,
      expiresOn: record.expiresOn,
      result: record.result,
      evaluatorUserId: record.evaluatorUserId,
      auditInstanceId: record.auditInstanceId,
      notes: record.notes,
      fileId: record.fileId,
      file: record.file
        ? {
            id: record.file.id,
            originalName: record.file.fileName,
          }
        : null,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    };
  }
}