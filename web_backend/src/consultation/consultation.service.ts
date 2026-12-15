import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { PermissionService } from '../permissions/permission.service';
import { UserRequest } from '../permissions/dto';
import { consultationRecordsPermission } from '../permissions/permissions';
import { ConsultationRecord } from './entities/consultation-record.entity';
import { ConsultationParticipant } from './entities/consultation-participant.entity';
import { consultationHttpError } from './consultation.errors';
import {
  ConsultationIsoItem,
  ConsultationMethod,
} from './consultation.enums';
import {
  CreateConsultationRecordDto,
  ConsultationRecordResponseDto,
  ParticipationReportResponseDto,
  UpdateConsultationRecordDto,
} from './dtos';
import { ConsultationRecordRegistry } from './consultation-record.registry';

@Injectable()
export class ConsultationService {
  private readonly logger = new Logger(ConsultationService.name);

  constructor(
    @InjectRepository(ConsultationRecord)
    private readonly recordRepository: Repository<ConsultationRecord>,
    @InjectRepository(ConsultationParticipant)
    private readonly participantRepository: Repository<ConsultationParticipant>,
    private readonly registry: ConsultationRecordRegistry,
    private readonly permissionService: PermissionService,
  ) {}

  private accessibleTeamIds(user: { teamIds?: number[] }): number[] {
    return Array.isArray(user.teamIds) && user.teamIds.length > 0
      ? user.teamIds
      : [-1];
  }

  private assertEnumValue<T extends Record<string, string>>(
    enumObj: T,
    value: string,
    errorCode: 'CONSULT_005' | 'CONSULT_006',
  ): void {
    if (!Object.values(enumObj).includes(value)) {
      throw new BadRequestException(consultationHttpError(errorCode));
    }
  }

  private validateParticipants(
    participants: CreateConsultationRecordDto['participants'],
  ): void {
    if (!participants?.length) {
      throw new BadRequestException(consultationHttpError('CONSULT_004'));
    }
    for (const p of participants) {
      const hasUser = Boolean(p.userId?.trim());
      const hasName = Boolean(p.name?.trim());
      if (!hasUser && !hasName) {
        throw new BadRequestException(consultationHttpError('CONSULT_007'));
      }
    }
  }

  private async resolveParentTeam(
    user: UserRequest,
    recordType: string,
    recordId: string,
  ): Promise<{ def: ReturnType<ConsultationRecordRegistry['require']>; teamId: number }> {
    const def = this.registry.get(recordType);
    if (!def) {
      throw new BadRequestException(consultationHttpError('CONSULT_001'));
    }
    const parentTeamId = await def.teamOf(recordId);
    const parentAccess = await this.permissionService.hasPermissions(
      user,
      def.permissionSubject,
      ['read'],
    );
    if (!parentAccess.hasPermission) {
      throw new NotFoundException(consultationHttpError('CONSULT_003'));
    }
    if (parentTeamId !== null) {
      if (!parentAccess.teamIds.includes(parentTeamId)) {
        throw new NotFoundException(consultationHttpError('CONSULT_003'));
      }
      const title = await def.title(recordId);
      if (title === null) {
        throw new NotFoundException(consultationHttpError('CONSULT_002'));
      }
      return { def, teamId: parentTeamId };
    }
    const title = await def.title(recordId);
    if (title === null) {
      throw new NotFoundException(consultationHttpError('CONSULT_002'));
    }
    if (!parentAccess.teamIds.length) {
      throw new NotFoundException(consultationHttpError('CONSULT_003'));
    }
    return { def, teamId: parentAccess.teamIds[0] };
  }

  private formatRecord(record: ConsultationRecord): ConsultationRecordResponseDto {
    return {
      id: record.id,
      recordType: record.recordType,
      recordId: record.recordId,
      topic: record.topic,
      isoItem: record.isoItem,
      method: record.method,
      heldAt: record.heldAt,
      siteId: record.siteId,
      inputReceived: record.inputReceived,
      response: record.response,
      teamId: record.teamId,
      createdById: record.createdById,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
      participants: (record.participants ?? []).map((p) => ({
        id: p.id,
        userId: p.userId,
        name: p.name,
        nonManagerial: p.nonManagerial,
        workerRepresentative: p.workerRepresentative,
        roleNote: p.roleNote,
      })),
    };
  }

  private async assertConsultationInTeams(
    user: UserRequest,
    teamId: number,
    action: string,
  ): Promise<void> {
    const access = await this.permissionService.hasPermissions(
      user,
      consultationRecordsPermission.subject,
      [action],
    );
    if (!access.hasPermission || !access.teamIds.includes(teamId)) {
      throw new NotFoundException(consultationHttpError('CONSULT_008'));
    }
  }

  async listByParent(
    recordType: string,
    recordId: string,
    user: UserRequest,
  ): Promise<ConsultationRecordResponseDto[]> {
    await this.resolveParentTeam(user, recordType, recordId);
    const teamIds = this.accessibleTeamIds(user);
    const records = await this.recordRepository.find({
      where: {
        recordType,
        recordId,
        deleted: false,
        teamId: In(teamIds),
      },
      relations: ['participants'],
      order: { heldAt: 'DESC' },
    });
    return records.map((r) => this.formatRecord(r));
  }

  async findOne(id: string, user: UserRequest): Promise<ConsultationRecordResponseDto> {
    const record = await this.recordRepository.findOne({
      where: { id, deleted: false },
      relations: ['participants'],
    });
    if (!record) {
      throw new NotFoundException(consultationHttpError('CONSULT_008'));
    }
    await this.assertConsultationInTeams(user, record.teamId, 'read');
    return this.formatRecord(record);
  }

  async create(
    dto: CreateConsultationRecordDto,
    user: UserRequest,
  ): Promise<ConsultationRecordResponseDto> {
    this.assertEnumValue(ConsultationIsoItem, dto.isoItem, 'CONSULT_005');
    this.assertEnumValue(ConsultationMethod, dto.method, 'CONSULT_006');
    this.validateParticipants(dto.participants);

    const { teamId } = await this.resolveParentTeam(
      user,
      dto.recordType,
      dto.recordId,
    );

    const access = await this.permissionService.hasPermissions(
      user,
      consultationRecordsPermission.subject,
      ['create'],
    );
    if (!access.hasPermission || !access.teamIds.includes(teamId)) {
      throw new NotFoundException(consultationHttpError('CONSULT_003'));
    }

    const now = Date.now();
    const record = new ConsultationRecord();
    record.id = uuidv4();
    record.recordType = dto.recordType;
    record.recordId = dto.recordId;
    record.topic = dto.topic;
    record.isoItem = dto.isoItem;
    record.method = dto.method;
    record.heldAt = dto.heldAt;
    record.siteId = dto.siteId ?? null;
    record.inputReceived = dto.inputReceived ?? null;
    record.response = dto.response ?? null;
    record.teamId = teamId;
    record.createdById = user.id;
    record.createdAt = now;
    record.updatedAt = now;
    record.deleted = false;
    record.participants = dto.participants.map((p) => {
      const row = new ConsultationParticipant();
      row.id = uuidv4();
      row.userId = p.userId?.trim() || null;
      row.name = p.name?.trim() || null;
      row.nonManagerial = p.nonManagerial;
      row.workerRepresentative = p.workerRepresentative ?? false;
      row.roleNote = p.roleNote ?? null;
      return row;
    });

    try {
      const saved = await this.recordRepository.save(record);
      const withParts = await this.recordRepository.findOne({
        where: { id: saved.id },
        relations: ['participants'],
      });
      return this.formatRecord(withParts!);
    } catch (err) {
      this.logger.error(err);
      throw new BadRequestException(consultationHttpError('CONSULT_009', { cause: err }));
    }
  }

  async update(
    id: string,
    dto: UpdateConsultationRecordDto,
    user: UserRequest,
  ): Promise<ConsultationRecordResponseDto> {
    const existing = await this.recordRepository.findOne({
      where: { id, deleted: false },
      relations: ['participants'],
    });
    if (!existing) {
      throw new NotFoundException(consultationHttpError('CONSULT_008'));
    }
    await this.assertConsultationInTeams(user, existing.teamId, 'update');
    this.assertEnumValue(ConsultationIsoItem, dto.isoItem, 'CONSULT_005');
    this.assertEnumValue(ConsultationMethod, dto.method, 'CONSULT_006');
    this.validateParticipants(dto.participants);

    const { teamId } = await this.resolveParentTeam(
      user,
      dto.recordType,
      dto.recordId,
    );
    if (teamId !== existing.teamId) {
      throw new NotFoundException(consultationHttpError('CONSULT_003'));
    }

    existing.recordType = dto.recordType;
    existing.recordId = dto.recordId;
    existing.topic = dto.topic;
    existing.isoItem = dto.isoItem;
    existing.method = dto.method;
    existing.heldAt = dto.heldAt;
    existing.siteId = dto.siteId ?? null;
    existing.inputReceived = dto.inputReceived ?? null;
    existing.response = dto.response ?? null;
    existing.updatedAt = Date.now();

    await this.participantRepository.delete({
      consultationRecordId: existing.id,
    });

    existing.participants = dto.participants.map((p) => {
      const row = new ConsultationParticipant();
      row.id = uuidv4();
      row.consultationRecordId = existing.id;
      row.userId = p.userId?.trim() || null;
      row.name = p.name?.trim() || null;
      row.nonManagerial = p.nonManagerial;
      row.workerRepresentative = p.workerRepresentative ?? false;
      row.roleNote = p.roleNote ?? null;
      return row;
    });

    try {
      await this.recordRepository.save(existing);
      const reloaded = await this.recordRepository.findOne({
        where: { id },
        relations: ['participants'],
      });
      return this.formatRecord(reloaded!);
    } catch (err) {
      this.logger.error(err);
      throw new BadRequestException(consultationHttpError('CONSULT_010', { cause: err }));
    }
  }

  async remove(id: string, user: UserRequest): Promise<void> {
    const existing = await this.recordRepository.findOne({
      where: { id, deleted: false },
    });
    if (!existing) {
      throw new NotFoundException(consultationHttpError('CONSULT_008'));
    }
    await this.assertConsultationInTeams(user, existing.teamId, 'delete');
    existing.deleted = true;
    existing.updatedAt = Date.now();
    await this.recordRepository.save(existing);
  }

  listTypes() {
    return this.registry.list().map((d) => ({
      type: d.type,
      labelKey: `consultation.recordTypes.${d.type}`,
      participationTracked: Boolean(d.participationTracked),
    }));
  }

  async participationReport(
    from: number,
    to: number,
    user: UserRequest,
    siteId?: string | null,
  ): Promise<ParticipationReportResponseDto> {
    const teamIds = this.accessibleTeamIds(user);
    const access = await this.permissionService.hasPermissions(
      user,
      consultationRecordsPermission.subject,
      ['read'],
    );
    if (!access.hasPermission) {
      throw new NotFoundException(consultationHttpError('CONSULT_008'));
    }

    const scopedTeamIds = teamIds.filter((id) => access.teamIds.includes(id));
    const rows: ParticipationReportResponseDto['rows'] = [];

    for (const def of this.registry.participationTrackedTypes()) {
      const parents = await def.listInPeriod({
        from,
        to,
        teamIds: scopedTeamIds,
        siteId: siteId ?? null,
      });
      const parentIds = parents.map((p) => p.id);
      let withParticipation = 0;
      const withoutParticipation: ParticipationReportResponseDto['rows'][0]['withoutParticipation'] =
        [];

      if (parentIds.length > 0) {
        const qb = this.recordRepository
          .createQueryBuilder('c')
          .leftJoinAndSelect('c.participants', 'p')
          .where('c.deleted = false')
          .andWhere('c.record_type = :recordType', { recordType: def.type })
          .andWhere('c.record_id IN (:...parentIds)', { parentIds })
          .andWhere('c.team_id IN (:...teamIds)', { teamIds: scopedTeamIds });
        if (siteId) {
          qb.andWhere('c.site_id = :siteId', { siteId });
        }
        const consultations = await qb.getMany();

        const participated = new Set<string>();
        for (const c of consultations) {
          const hasWorker = (c.participants ?? []).some((p) => p.nonManagerial);
          if (hasWorker) {
            participated.add(c.recordId);
          }
        }
        withParticipation = participated.size;

        for (const parent of parents) {
          if (!participated.has(parent.id)) {
            withoutParticipation.push({
              id: parent.id,
              title: parent.title ?? (await def.title(parent.id)),
              link: parent.link ?? def.link(parent.id),
              createdAt: parent.createdAt,
            });
          }
        }
      }

      const totalInPeriod = parents.length;
      const participationPercent =
        totalInPeriod === 0
          ? null
          : Math.round((withParticipation / totalInPeriod) * 1000) / 10;

      rows.push({
        recordType: def.type,
        labelKey: `consultation.recordTypes.${def.type}`,
        totalInPeriod,
        withWorkerParticipation: withParticipation,
        participationPercent,
        withoutParticipation,
      });
    }

    return {
      from,
      to,
      siteId: siteId ?? null,
      rows,
    };
  }

  /** Used by participation report tests and extensions. */
  getRegistry(): ConsultationRecordRegistry {
    return this.registry;
  }
}