import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  ActionChangeRequest,
  ActionChangeRequestStatus,
  ActionChangeRequestType,
} from './action-change-request.entity';
import { actionChangeRequestHttpError } from './action-change-request.errors';
import {
  ImmediateAction,
  ImmediateActionStatus,
} from '../immediate-action.entity';
import { ActionService } from './action.service';
import { ActionParentRegistry } from './action-parent.registry';
import { startOfLocalDay, DEFAULT_TIME_ZONE } from '../../util/deadline';
import { PermissionService } from '../../permissions/permission.service';
import {
  actionChangeRequestPermission,
  immediateActionPermission,
} from '../../permissions/permissions';
import { User } from '../../user/user.entity';
import { BaseUserDTO } from '../../user/user.dto';
import {
  CreateActionChangeRequestDto,
  ActionChangeRequestResponseDto,
  DecideActionChangeRequestDto,
} from './dtos';
import {
  NotificationInfoParam,
  NotificationInfoResponse,
  NotificationRecipient,
} from '../../notification/notification-handler/dto';

@Injectable()
export class ActionChangeRequestService {
  private readonly logger = new Logger(ActionChangeRequestService.name);

  constructor(
    @InjectRepository(ActionChangeRequest)
    private readonly changeRequestRepository: Repository<ActionChangeRequest>,
    @InjectRepository(ImmediateAction)
    private readonly actionRepository: Repository<ImmediateAction>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly actionService: ActionService,
    private readonly parentRegistry: ActionParentRegistry,
    private readonly permissionService: PermissionService,
  ) {}

  async create(
    actionId: string,
    dto: CreateActionChangeRequestDto,
    user: { id: string; teamIds?: number[] },
  ): Promise<{ id: string }> {
    const action = await this.loadActionForChange(actionId);

    this.assertOwner(action, user.id);
    this.assertNotVerified(action);
    this.assertReason(dto.reason);

    const type = this.mapDtoType(dto.type);
    await this.assertNoPending(actionId, type);

    if (type === ActionChangeRequestType.DUE_DATE) {
      if (dto.proposedDueDate == null) {
        throw new BadRequestException(
          actionChangeRequestHttpError('ACTION_CR_014'),
        );
      }
      await this.assertDueDateValid(action, dto.proposedDueDate);
    } else {
      if (!dto.proposedOwnerId?.trim()) {
        throw new BadRequestException(
          actionChangeRequestHttpError('ACTION_CR_014'),
        );
      }
      await this.assertOwnerCandidate(action, dto.proposedOwnerId, user.id);
    }

    const row = this.changeRequestRepository.create({
      actionId,
      action: { id: actionId } as ImmediateAction,
      type,
      requestedById: user.id,
      requestedBy: { id: user.id } as User,
      proposedDueDate:
        type === ActionChangeRequestType.DUE_DATE ? dto.proposedDueDate! : null,
      proposedOwnerId:
        type === ActionChangeRequestType.OWNER ? dto.proposedOwnerId! : null,
      proposedOwner:
        type === ActionChangeRequestType.OWNER
          ? ({ id: dto.proposedOwnerId! } as User)
          : null,
      previousDueDate: action.dueDate ?? null,
      previousOwnerId: action.assignedTo?.id ?? null,
      reason: dto.reason.trim(),
      status: ActionChangeRequestStatus.PENDING,
      createdAt: Date.now(),
    });
    const saved = await this.changeRequestRepository.save(row);
    return { id: saved.id };
  }

  async listForAction(
    actionId: string,
    user: { id: string; teamIds?: number[] },
  ): Promise<ActionChangeRequestResponseDto[]> {
    await this.assertCanReadAction(actionId, user);
    const rows = await this.changeRequestRepository.find({
      where: { actionId, deleted: false },
      relations: ['requestedBy', 'proposedOwner', 'decidedBy'],
      order: { createdAt: 'DESC' },
    });
    return rows.map((r) => this.format(r));
  }

  async listPendingForDecider(
    user: { id: string },
  ): Promise<ActionChangeRequestResponseDto[]> {
    const qb = this.changeRequestRepository
      .createQueryBuilder('cr')
      .leftJoinAndSelect('cr.action', 'action')
      .leftJoinAndSelect('cr.requestedBy', 'requestedBy')
      .leftJoinAndSelect('cr.proposedOwner', 'proposedOwner')
      .leftJoinAndSelect('cr.decidedBy', 'decidedBy')
      .leftJoinAndSelect('action.createdBy', 'createdBy')
      .where('cr.deleted = :deleted', { deleted: false })
      .andWhere('cr.status = :status', {
        status: ActionChangeRequestStatus.PENDING,
      });

    const rows = await qb.getMany();
    const mine = rows.filter((r) => this.deciderId(r.action) === user.id);
    return mine.map((r) => this.format(r));
  }

  async decide(
    requestId: string,
    dto: DecideActionChangeRequestDto,
    user: { id: string; teamIds?: number[] },
  ): Promise<void> {
    const queryRunner =
      this.changeRequestRepository.manager.connection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const request = await queryRunner.manager.findOne(ActionChangeRequest, {
        where: { id: requestId, deleted: false },
        relations: ['action', 'action.assignedTo', 'action.verifier', 'action.createdBy'],
      });
      if (!request) {
        throw new NotFoundException(actionChangeRequestHttpError('ACTION_CR_011'));
      }
      if (request.status !== ActionChangeRequestStatus.PENDING) {
        throw new BadRequestException(actionChangeRequestHttpError('ACTION_CR_012'));
      }
      const deciderId = this.deciderId(request.action);
      if (!deciderId || user.id !== deciderId) {
        throw new BadRequestException(actionChangeRequestHttpError('ACTION_CR_008'));
      }
      if (user.id === request.requestedById) {
        throw new BadRequestException(actionChangeRequestHttpError('ACTION_CR_009'));
      }

      const now = Date.now();
      if (dto.decision === 'approved') {
        if (request.type === ActionChangeRequestType.DUE_DATE) {
          await this.actionService.applyApprovedChangeRequest(
            request.actionId,
            { dueDate: request.proposedDueDate! },
            queryRunner.manager,
          );
        } else {
          await this.actionService.applyApprovedChangeRequest(
            request.actionId,
            { assigneeUserId: request.proposedOwnerId! },
            queryRunner.manager,
          );
        }
        request.status = ActionChangeRequestStatus.APPROVED;
      } else {
        request.status = ActionChangeRequestStatus.REJECTED;
      }
      request.decidedById = user.id;
      request.decidedBy = { id: user.id } as User;
      request.decidedAt = now;
      request.decisionNote = dto.note?.trim() || null;
      await queryRunner.manager.save(request);
      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async cancel(requestId: string, user: { id: string }): Promise<void> {
    const request = await this.changeRequestRepository.findOne({
      where: { id: requestId, deleted: false },
    });
    if (!request) {
      throw new NotFoundException(actionChangeRequestHttpError('ACTION_CR_011'));
    }
    if (request.status !== ActionChangeRequestStatus.PENDING) {
      throw new BadRequestException(actionChangeRequestHttpError('ACTION_CR_012'));
    }
    if (request.requestedById !== user.id) {
      throw new BadRequestException(actionChangeRequestHttpError('ACTION_CR_013'));
    }
    request.status = ActionChangeRequestStatus.CANCELLED;
    request.decidedAt = Date.now();
    await this.changeRequestRepository.save(request);
  }

  async getNotificationInfo(
    data: NotificationInfoParam,
  ): Promise<NotificationInfoResponse> {
    const none = (): NotificationInfoResponse => ({
      skip: true,
      route: '',
      recipients: [],
    });
    try {
      if (data.subject !== actionChangeRequestPermission.subject) {
        return none();
      }
      const request = await this.changeRequestRepository.findOne({
        where: { id: String(data.entityId), deleted: false },
        relations: [
          'requestedBy',
          'proposedOwner',
          'action',
          'action.verifier',
          'action.createdBy',
        ],
      });
      if (!request?.action) {
        return none();
      }

      const actionRoute = `tasks/immediate-actions/${request.actionId}`;

      if (data.method === 'createChangeRequest') {
        const deciderId = this.deciderId(request.action);
        if (!deciderId) {
          return none();
        }
        const decider = await this.userRepository.findOne({
          where: { id: deciderId, deleted: false },
        });
        return this.notificationResult(actionRoute, [
          this.recipient(decider, 'requested a change to an action you verify', data.userId),
        ]);
      }

      if (data.method === 'decideChangeRequest') {
        const recipients: NotificationRecipient[] = [
          this.recipient(
            request.requestedBy,
            request.status === ActionChangeRequestStatus.APPROVED
              ? 'approved your action change request'
              : 'rejected your action change request',
            data.userId,
          ),
        ];
        if (
          request.status === ActionChangeRequestStatus.APPROVED &&
          request.type === ActionChangeRequestType.OWNER &&
          request.proposedOwner
        ) {
          recipients.push(
            this.recipient(
              request.proposedOwner,
              'was assigned an action transferred to you',
              data.userId,
            ),
          );
        }
        return this.notificationResult(actionRoute, recipients);
      }

      if (data.method === 'cancelChangeRequest') {
        const deciderId = this.deciderId(request.action);
        const decider = deciderId
          ? await this.userRepository.findOne({
              where: { id: deciderId, deleted: false },
            })
          : null;
        return this.notificationResult(actionRoute, [
          this.recipient(
            decider,
            'cancelled their action change request',
            data.userId,
          ),
        ]);
      }

      return none();
    } catch (error) {
      this.logger.error(`getNotificationInfo: ${(error as Error).message}`);
      return none();
    }
  }

  private notificationResult(
    route: string,
    recipients: NotificationRecipient[],
  ): NotificationInfoResponse {
    const filtered = recipients.filter((r) => r.user?.id);
    return { skip: filtered.length === 0, route, recipients: filtered };
  }

  private recipient(
    user: User | null | undefined,
    message: string,
    actorId?: string,
  ): NotificationRecipient {
    if (!user?.id || user.id === actorId) {
      return { user: null as any, message: '' };
    }
    return { user, message };
  }

  private deciderId(action: ImmediateAction): string | null {
    if (action.verifierId) {
      return action.verifierId;
    }
    return action.createdBy?.id ?? null;
  }

  private async loadActionForChange(actionId: string): Promise<ImmediateAction> {
    const action = await this.actionRepository.findOne({
      where: { id: actionId },
      relations: ['assignedTo', 'verifier', 'createdBy'],
    });
    if (!action) {
      throw new NotFoundException(actionChangeRequestHttpError('ACTION_CR_015'));
    }
    return action;
  }

  private assertOwner(action: ImmediateAction, userId: string): void {
    if (action.assignedTo?.id !== userId) {
      throw new BadRequestException(actionChangeRequestHttpError('ACTION_CR_001'));
    }
  }

  private assertNotVerified(action: ImmediateAction): void {
    if (action.status === ImmediateActionStatus.VERIFIED) {
      throw new BadRequestException(actionChangeRequestHttpError('ACTION_CR_007'));
    }
  }

  private assertReason(reason: string): void {
    if (!reason || reason.trim().length < 10) {
      throw new BadRequestException(actionChangeRequestHttpError('ACTION_CR_002'));
    }
  }

  private async assertNoPending(
    actionId: string,
    type: ActionChangeRequestType,
  ): Promise<void> {
    const existing = await this.changeRequestRepository.findOne({
      where: {
        actionId,
        type,
        status: ActionChangeRequestStatus.PENDING,
        deleted: false,
      },
    });
    if (existing) {
      throw new BadRequestException(actionChangeRequestHttpError('ACTION_CR_006'));
    }
  }

  private async assertDueDateValid(
    action: ImmediateAction,
    proposedDueDate: number,
  ): Promise<void> {
    const startToday = startOfLocalDay(Date.now(), DEFAULT_TIME_ZONE);
    if (proposedDueDate < startToday) {
      throw new BadRequestException(actionChangeRequestHttpError('ACTION_CR_003'));
    }
    const def = this.parentRegistry.get(action.parentType);
    if (def?.maxDueDate) {
      const max = await def.maxDueDate(action.parentId);
      if (max != null && proposedDueDate > max) {
        throw new BadRequestException(actionChangeRequestHttpError('ACTION_CR_004'));
      }
    }
  }

  private async assertOwnerCandidate(
    action: ImmediateAction,
    proposedOwnerId: string,
    requesterId: string,
  ): Promise<void> {
    const ownerId = action.assignedTo?.id;
    const verifierId = action.verifierId;
    if (
      proposedOwnerId === ownerId ||
      proposedOwnerId === verifierId ||
      proposedOwnerId === requesterId
    ) {
      throw new BadRequestException(actionChangeRequestHttpError('ACTION_CR_005'));
    }
    const user = await this.userRepository.findOne({
      where: { id: proposedOwnerId, deleted: false, isActive: true },
    });
    if (!user) {
      throw new BadRequestException(actionChangeRequestHttpError('ACTION_CR_010'));
    }
    const def = this.parentRegistry.require(action.parentType);
    const teamId = await def.teamOf(action.parentId);
    if (teamId == null) {
      throw new BadRequestException(actionChangeRequestHttpError('ACTION_CR_010'));
    }
    const eligible = await this.permissionService.usersWithAccess(
      [teamId],
      { id: requesterId, username: '', teamIds: [] },
      immediateActionPermission.subject,
      false,
    );
    if (!eligible.some((u) => u.id === proposedOwnerId)) {
      throw new BadRequestException(actionChangeRequestHttpError('ACTION_CR_010'));
    }
  }

  private async assertCanReadAction(
    actionId: string,
    user: { id: string; teamIds?: number[] },
  ): Promise<void> {
    const action = await this.loadActionForChange(actionId);
    const def = this.parentRegistry.get(action.parentType);
    if (!def) {
      throw new NotFoundException(actionChangeRequestHttpError('ACTION_CR_015'));
    }
    const teamId = await def.teamOf(action.parentId);
    if (teamId == null) {
      throw new NotFoundException(actionChangeRequestHttpError('ACTION_CR_015'));
    }
    const teamIds = user.teamIds ?? [];
    if (!teamIds.includes(teamId)) {
      throw new NotFoundException(actionChangeRequestHttpError('ACTION_CR_015'));
    }
    const canRead = await this.permissionService.hasPermissions(
      user,
      immediateActionPermission.subject,
      ['read'],
    );
    if (!canRead.hasPermission) {
      throw new NotFoundException(actionChangeRequestHttpError('ACTION_CR_015'));
    }
  }

  private mapDtoType(type: string): ActionChangeRequestType {
    if (type === ActionChangeRequestType.DUE_DATE) {
      return ActionChangeRequestType.DUE_DATE;
    }
    if (type === ActionChangeRequestType.OWNER) {
      return ActionChangeRequestType.OWNER;
    }
    throw new BadRequestException(actionChangeRequestHttpError('ACTION_CR_014'));
  }

  private format(row: ActionChangeRequest): ActionChangeRequestResponseDto {
    return {
      id: row.id,
      actionId: row.actionId,
      type: row.type as any,
      requestedBy: this.formatUser(row.requestedBy),
      proposedDueDate: row.proposedDueDate,
      proposedOwner: row.proposedOwner
        ? this.formatUser(row.proposedOwner)
        : null,
      previousDueDate: row.previousDueDate,
      previousOwnerId: row.previousOwnerId,
      reason: row.reason,
      status: row.status as any,
      decidedBy: row.decidedBy ? this.formatUser(row.decidedBy) : null,
      decidedAt: row.decidedAt,
      decisionNote: row.decisionNote,
      createdAt: row.createdAt,
    };
  }

  private formatUser(user?: User | null): BaseUserDTO {
    if (!user) {
      return { id: '', fname: '', lname: '', email: '' };
    }
    return {
      id: user.id,
      fname: user.fname,
      lname: user.lname,
      email: user.email,
    };
  }
}