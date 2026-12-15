import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  ActionHierarchyLevel,
  ActionPriority,
  ImmediateAction,
  ImmediateActionEvidenceType,
  ImmediateActionStatus,
} from '../immediate-action.entity';
import { immediateActionHttpError } from '../immediate-action.errors';
import { User } from '../../user/user.entity';
import { PermissionService } from '../../permissions/permission.service';
import {
  immediateActionPermission,
} from '../../permissions/permissions';
import { ActionParentRegistry } from './action-parent.registry';
import {
  hierarchyJustificationValid,
  requiresHierarchyJustification,
  verificationNoteValid,
} from './hierarchy';
import { BaseUserDTO } from '../../user/user.dto';
import {
  ImmediateActionComment,
  ImmediateActionCommentType,
} from '../immediate-action-comment.entity';
import { ImmediateActionEvidence } from '../evidence.entity';
import {
  ImmediateActionCommentResponse,
  ImmediateActionEvidenceResponse,
  PermissionChecker,
} from '../immediate-action-common.service';
import { ActionResponseDto } from './dtos';
import { getLocalStartOfDay } from '../../util/helper-util';
import { DataSource } from 'typeorm';
import {
  RECORD_TYPE_IMMEDIATE_ACTION,
  SignatureService,
} from '../../signatures/signature.service';
import {
  SignatureMeaning,
  SignatureMethod,
} from '../../signatures/signature.entity';

export type CreateActionParams = {
  parentType: string;
  parentId: string;
  description: string;
  assigneeUserId: string;
  verifierUserId: string;
  dueDate?: number;
  priority?: ActionPriority;
  hierarchyLevel?: ActionHierarchyLevel | null;
  hierarchyJustification?: string | null;
  evidenceType?: ImmediateActionEvidenceType;
};

export type UpdateActionParams = {
  description?: string;
  assigneeUserId?: string;
  verifierUserId?: string;
  dueDate?: number;
  priority?: ActionPriority;
  hierarchyLevel?: ActionHierarchyLevel | null;
  hierarchyJustification?: string | null;
  evidenceType?: ImmediateActionEvidenceType;
  status?: ImmediateActionStatus;
  rejectionExplanation?: string;
};

@Injectable()
export class ActionService {
  constructor(
    @InjectRepository(ImmediateAction)
    private readonly actionRepository: Repository<ImmediateAction>,
    @InjectRepository(ImmediateActionComment)
    private readonly commentRepository: Repository<ImmediateActionComment>,
  private readonly parentRegistry: ActionParentRegistry,
    private readonly permissionService: PermissionService,
    private readonly signatureService: SignatureService,
    private readonly dataSource: DataSource,
  ) {}

  async listActions(
    user: { id: string; teamIds?: number[] },
    filter: {
      parentType?: string;
      parentId?: string;
      status?: ImmediateActionStatus;
      assigneeId?: string;
      verifierId?: string;
      overdue?: boolean;
      page?: number;
      perPage?: number;
    },
  ): Promise<ActionResponseDto[]> {
    const qb = this.actionRepository
      .createQueryBuilder('action')
      .leftJoinAndSelect('action.assignedTo', 'assignedTo')
      .leftJoinAndSelect('action.verifier', 'verifier')
      .leftJoinAndSelect('action.verifiedBy', 'verifiedBy')
      .leftJoinAndSelect('action.createdBy', 'createdBy')
      .leftJoinAndSelect('action.evidence', 'evidence')
      .leftJoinAndSelect('evidence.createdBy', 'evidenceCreatedBy')
      .leftJoinAndSelect('action.comments', 'comments')
      .leftJoinAndSelect('comments.createdBy', 'commentCreatedBy');

    if (filter.parentType) {
      qb.andWhere('action.parentType = :parentType', {
        parentType: filter.parentType,
      });
    }
    if (filter.parentId) {
      qb.andWhere('action.parentId = :parentId', {
        parentId: filter.parentId,
      });
    }
    if (filter.status) {
      qb.andWhere('action.status = :status', { status: filter.status });
    }
    if (filter.assigneeId) {
      qb.andWhere('assignedTo.id = :assigneeId', {
        assigneeId: filter.assigneeId,
      });
    }
    if (filter.verifierId) {
      qb.andWhere('verifier.id = :verifierId', {
        verifierId: filter.verifierId,
      });
    }
    if (filter.overdue) {
      const startOfToday = getLocalStartOfDay(Date.now());
      qb.andWhere('action.dueDate < :startOfToday', { startOfToday });
    }

    qb.orderBy('action.createdAt', 'DESC');

    const perPage = filter.perPage ?? 50;
    const page = filter.page ?? 1;
    qb.take(perPage).skip((page - 1) * perPage);

    const rows = await qb.getMany();
    const visible: ActionResponseDto[] = [];
    for (const action of rows) {
      if (await this.userCanReadAction(user, action)) {
        visible.push(await this.formatResponse(action));
      }
    }
    return visible;
  }

  async getAction(
    id: string,
    user: { id: string; teamIds?: number[] },
  ): Promise<ActionResponseDto> {
    const action = await this.loadAction(id);
    if (!(await this.userCanReadAction(user, action))) {
      throw new NotFoundException(
        immediateActionHttpError('IMMEDIATE_ACTION_005'),
      );
    }
    return this.formatResponse(action);
  }

  async createAction(
    params: CreateActionParams,
    user: { id: string; teamIds?: number[] },
    options?: { permissionChecker?: PermissionChecker },
  ): Promise<{ id: string }> {
    const def = this.parentRegistry.get(params.parentType);
    if (!def) {
      throw new BadRequestException(
        immediateActionHttpError('IMMEDIATE_ACTION_025'),
      );
    }

    const teamId = await def.teamOf(params.parentId);
    if (teamId == null) {
      throw new NotFoundException(
        immediateActionHttpError('IMMEDIATE_ACTION_001', {
          params: { entityName: params.parentType },
        }),
      );
    }

    await def.assertMutable?.(params.parentId);

    if (options?.permissionChecker) {
      const allowed = await options.permissionChecker.checkAccess(
        user,
        [String(teamId)],
      );
      if (!allowed) {
        throw new NotFoundException(
          immediateActionHttpError('IMMEDIATE_ACTION_002'),
        );
      }
    } else {
      await this.assertTeamPermission(
        user,
        teamId,
        'create',
        def.permissionSubject,
      );
    }

    this.assertVerifierDistinct(
      params.assigneeUserId,
      params.verifierUserId,
    );

    await this.validateDueDate(def, params.parentId, params.dueDate);
    await this.validateHierarchy(
      params.parentType,
      params.parentId,
      undefined,
      params.hierarchyLevel,
      params.hierarchyJustification,
    );

    const action = this.actionRepository.create({
      parentType: params.parentType,
      parentId: params.parentId,
      description: params.description,
      assignedTo: { id: params.assigneeUserId } as User,
      verifier: { id: params.verifierUserId } as User,
      verifierId: params.verifierUserId,
      dueDate: params.dueDate,
      priority: params.priority ?? ActionPriority.MEDIUM,
      hierarchyLevel: params.hierarchyLevel ?? null,
      hierarchyJustification: params.hierarchyJustification ?? null,
      status: ImmediateActionStatus.OPEN,
      evidenceType: params.evidenceType ?? ImmediateActionEvidenceType.FILE,
      createdBy: { id: user.id } as User,
      createdAt: Date.now(),
    });
    this.applyTypedParentFks(action);

    const saved = await this.actionRepository.save(action);
    return { id: saved.id };
  }

  async updateAction(
    id: string,
    params: UpdateActionParams,
    user: { id: string; teamIds?: number[] },
    permissionChecker?: PermissionChecker,
  ): Promise<void> {
    const action = await this.loadAction(id, [
      'assignedTo',
      'verifier',
      'nc',
      'risk',
    ]);

    const allowAssigneeStatusOnly = this.isAssigneeStatusOnlyUpdate(
      action,
      user.id,
      params,
    );

    if (!allowAssigneeStatusOnly) {
      await this.assertUserCanUpdateAction(user, action, permissionChecker);
    }

    if (action.status === ImmediateActionStatus.VERIFIED) {
      throw new BadRequestException(
        immediateActionHttpError('IMMEDIATE_ACTION_006'),
      );
    }

    if (
      params.status === ImmediateActionStatus.VERIFIED ||
      params.status === ImmediateActionStatus.REJECTED
    ) {
      if (params.status === ImmediateActionStatus.VERIFIED) {
        throw new BadRequestException(
          immediateActionHttpError('IMMEDIATE_ACTION_031'),
        );
      }
    }

    const nextAssignee = params.assigneeUserId ?? action.assignedTo?.id;
    const nextVerifier = params.verifierUserId ?? action.verifierId;
    if (nextAssignee && nextVerifier) {
      this.assertVerifierDistinct(nextAssignee, nextVerifier);
    }

    if (params.status !== undefined) {
      await this.applyStatusChange(action, params, user);
    }

    if (params.description !== undefined) {
      action.description = params.description;
    }
    if (params.assigneeUserId !== undefined) {
      action.assignedTo = { id: params.assigneeUserId } as User;
      action.status = ImmediateActionStatus.OPEN;
    }
    if (params.verifierUserId !== undefined) {
      action.verifier = { id: params.verifierUserId } as User;
      action.verifierId = params.verifierUserId;
    }
    if (params.dueDate !== undefined) {
      const def = this.parentRegistry.require(action.parentType);
      await this.validateDueDate(def, action.parentId, params.dueDate);
      action.dueDate = params.dueDate;
    }
    if (params.priority !== undefined) {
      action.priority = params.priority;
    }
    if (params.hierarchyLevel !== undefined) {
      action.hierarchyLevel = params.hierarchyLevel;
    }
    if (params.hierarchyJustification !== undefined) {
      action.hierarchyJustification = params.hierarchyJustification;
    }
    if (params.evidenceType !== undefined) {
      action.evidenceType = params.evidenceType;
    }

    const level =
      params.hierarchyLevel !== undefined
        ? params.hierarchyLevel
        : action.hierarchyLevel;
    const justification =
      params.hierarchyJustification !== undefined
        ? params.hierarchyJustification
        : action.hierarchyJustification;
    await this.validateHierarchy(
      action.parentType,
      action.parentId,
      action.id,
      level,
      justification,
    );

    await this.actionRepository.save(action);

    if (
      params.status === ImmediateActionStatus.REJECTED &&
      params.rejectionExplanation?.trim()
    ) {
      await this.createCommentInternal(
        action,
        params.rejectionExplanation.trim(),
        user,
        ImmediateActionCommentType.REJECTION,
      );
    }
  }

  /** Applies an approved owner or due-date change request (skips editor permission checks). */
  async applyApprovedChangeRequest(
    id: string,
    params: Pick<UpdateActionParams, 'assigneeUserId' | 'dueDate'>,
    manager?: import('typeorm').EntityManager,
  ): Promise<void> {
    const repo = manager
      ? manager.getRepository(ImmediateAction)
      : this.actionRepository;
    const action = await repo.findOne({
      where: { id },
      relations: ['assignedTo', 'verifier', 'nc', 'risk'],
    });
    if (!action) {
      throw new NotFoundException(
        immediateActionHttpError('IMMEDIATE_ACTION_005'),
      );
    }
    if (action.status === ImmediateActionStatus.VERIFIED) {
      throw new BadRequestException(
        immediateActionHttpError('IMMEDIATE_ACTION_006'),
      );
    }

    const def = this.parentRegistry.require(action.parentType);
    await def.assertMutable?.(action.parentId);

    if (params.dueDate !== undefined) {
      await this.validateDueDate(def, action.parentId, params.dueDate);
      action.dueDate = params.dueDate;
    }
    if (params.assigneeUserId !== undefined) {
      const verifierId = action.verifierId;
      if (verifierId) {
        this.assertVerifierDistinct(params.assigneeUserId, verifierId);
      }
      action.assignedTo = { id: params.assigneeUserId } as User;
      action.status = ImmediateActionStatus.OPEN;
    }

    await repo.save(action);
  }

  async verifyAction(
    id: string,
    outcome: ImmediateActionStatus.VERIFIED | ImmediateActionStatus.REJECTED,
    user: { id: string; teamIds?: number[] },
    verificationNote?: string,
    rejectionExplanation?: string,
    permissionChecker?: PermissionChecker,
  ): Promise<void> {
    const action = await this.loadAction(id, ['assignedTo', 'verifier']);
    const recordVersionBefore = action.updatedAt ?? action.createdAt;

    if (action.status !== ImmediateActionStatus.READY_FOR_VERIFICATION) {
      throw new BadRequestException(
        immediateActionHttpError('IMMEDIATE_ACTION_029'),
      );
    }

  const ownerId = action.assignedTo?.id;
    if (ownerId && user.id === ownerId) {
      throw new BadRequestException(
        immediateActionHttpError('IMMEDIATE_ACTION_028'),
      );
    }

    if (action.verifierId) {
      if (user.id !== action.verifierId) {
        throw new BadRequestException(
          immediateActionHttpError('IMMEDIATE_ACTION_028'),
        );
      }
    } else {
      await this.assertUserCanUpdateAction(user, action, permissionChecker);
      if (ownerId && user.id === ownerId) {
        throw new BadRequestException(
          immediateActionHttpError('IMMEDIATE_ACTION_028'),
        );
      }
    }

    const now = Date.now();

    if (outcome === ImmediateActionStatus.VERIFIED) {
      if (!verificationNoteValid(verificationNote)) {
        throw new BadRequestException(
          immediateActionHttpError('IMMEDIATE_ACTION_030'),
        );
      }
      action.status = ImmediateActionStatus.VERIFIED;
      action.verifiedAt = now;
      action.closedAt = now;
      action.verifiedBy = { id: user.id } as User;
      action.verificationNote = verificationNote!.trim();
    } else {
      const reason = rejectionExplanation?.trim();
      if (!reason) {
        throw new BadRequestException(
          immediateActionHttpError('IMMEDIATE_ACTION_033'),
        );
      }
      action.status = ImmediateActionStatus.REJECTED;
      action.rejectionExplanation = reason;
      await this.createCommentInternal(
        action,
        reason,
        user,
        ImmediateActionCommentType.REJECTION,
      );
    }

    await this.dataSource.transaction(async (manager) => {
      await manager.save(action);
      if (outcome === ImmediateActionStatus.VERIFIED) {
        await this.signatureService.sign(
          {
            recordType: RECORD_TYPE_IMMEDIATE_ACTION,
            recordId: action.id,
            recordVersion: `updated:${recordVersionBefore}`,
            meaning: SignatureMeaning.VERIFIED,
            signerId: user.id,
            method: SignatureMethod.CLICK,
            content: {
              description: action.description,
              dueDate: action.dueDate ?? null,
              ownerId: action.assignedTo?.id ?? null,
              verificationNote: action.verificationNote ?? null,
            },
          },
          manager,
        );
      }
    });
  }

  async formatResponse(action: ImmediateAction): Promise<ActionResponseDto> {
    const def = this.parentRegistry.get(action.parentType);
    let parentTitle: string | null = null;
    let parentLink: string | null = null;
    if (def) {
      parentTitle = await def.title(action.parentId);
      parentLink = await Promise.resolve(
        def.link(action.parentId, action.id),
      );
    }

    return {
      id: action.id,
      parentType: action.parentType,
      parentId: action.parentId,
      parentEntityId: action.parentId,
      parentTitle,
      parentLink,
      description: action.description,
      assignedTo: this.formatUser(action.assignedTo),
      createdBy: this.formatUser(action.createdBy),
      verifier: action.verifier ? this.formatUser(action.verifier) : null,
      dueDate: action.dueDate,
      priority: action.priority ?? ActionPriority.MEDIUM,
      hierarchyLevel: action.hierarchyLevel,
      hierarchyJustification: action.hierarchyJustification,
      verificationNote: action.verificationNote,
      status: action.status,
      evidenceType: action.evidenceType ?? ImmediateActionEvidenceType.FILE,
      verifiedBy: action.verifiedBy
        ? this.formatUser(action.verifiedBy)
        : undefined,
      verifiedAt: action.verifiedAt,
      closedAt: action.closedAt,
      appliedAt: action.appliedAt,
      rejectionExplanation: action.rejectionExplanation,
      createdAt: action.createdAt,
      evidences:
        action.evidence?.map((e) => this.formatEvidenceResponse(e)) ?? [],
      comments: (action.comments || [])
        .slice()
        .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0))
        .map((c) => this.formatCommentResponse(c)),
    };
  }

  async teamIdForAction(action: ImmediateAction): Promise<number | null> {
    const def = this.parentRegistry.get(action.parentType);
    if (!def) return null;
    return def.teamOf(action.parentId);
  }

  private async userCanReadAction(
    user: { id: string; teamIds?: number[] },
    action: ImmediateAction,
  ): Promise<boolean> {
    const def = this.parentRegistry.get(action.parentType);
    if (!def) return false;
    const teamId = await def.teamOf(action.parentId);
    if (teamId == null) return false;
    try {
      await this.assertTeamPermission(user, teamId, 'read', def.permissionSubject);
      return true;
    } catch {
      return false;
    }
  }

  private async assertUserCanUpdateAction(
    user: { id: string; teamIds?: number[] },
    action: ImmediateAction,
    permissionChecker?: PermissionChecker,
  ): Promise<void> {
    const def = this.parentRegistry.require(action.parentType);
    const teamId = await def.teamOf(action.parentId);
    if (teamId == null) {
      throw new NotFoundException(
        immediateActionHttpError('IMMEDIATE_ACTION_005'),
      );
    }
    if (permissionChecker) {
      const ok = await permissionChecker.checkAccess(user, [String(teamId)]);
      if (!ok) {
        throw new NotFoundException(
          immediateActionHttpError('IMMEDIATE_ACTION_002'),
        );
      }
      return;
    }
    await this.assertTeamPermission(
      user,
      teamId,
      'update',
      def.permissionSubject,
    );
  }

  private async assertTeamPermission(
    user: { id: string; teamIds?: number[] },
    teamId: number,
    action: 'create' | 'read' | 'update' | 'delete',
    parentSubject: string,
  ): Promise<void> {
    const teamIds = user.teamIds ?? [];
    if (!teamIds.includes(teamId)) {
      throw new NotFoundException(
        immediateActionHttpError('IMMEDIATE_ACTION_002'),
      );
    }
    const [onAction, onParent] = await Promise.all([
      this.permissionService.hasPermissions(
        user,
        immediateActionPermission.subject,
        [action],
      ),
      this.permissionService.hasPermissions(user, parentSubject, ['read']),
    ]);
    if (!onAction || !onParent) {
      throw new NotFoundException(
        immediateActionHttpError('IMMEDIATE_ACTION_002'),
      );
    }
  }

  private assertVerifierDistinct(assigneeId: string, verifierId: string): void {
    if (!verifierId?.trim()) {
      throw new BadRequestException(
        immediateActionHttpError('IMMEDIATE_ACTION_026'),
      );
    }
    if (assigneeId === verifierId) {
      throw new BadRequestException(
        immediateActionHttpError('IMMEDIATE_ACTION_027'),
      );
    }
  }

  private async validateDueDate(
    def: { maxDueDate?: (parentId: string) => Promise<number | null> },
    parentId: string,
    dueDate?: number,
  ): Promise<void> {
    if (!dueDate || !def.maxDueDate) return;
    const max = await def.maxDueDate(parentId);
    if (max != null && dueDate > max) {
      throw new BadRequestException(
        immediateActionHttpError('IMMEDIATE_ACTION_004'),
      );
    }
  }

  private async validateHierarchy(
    parentType: string,
    parentId: string,
    excludeActionId: string | undefined,
    hierarchyLevel: ActionHierarchyLevel | null | undefined,
    justification: string | null | undefined,
  ): Promise<void> {
    const def = this.parentRegistry.get(parentType);
    if (!def?.isHighRisk) return;

    const siblings = await this.actionRepository.find({
      where: { parentType, parentId },
      select: ['id', 'hierarchyLevel'],
    });
    const otherLevels = siblings
      .filter((s) => s.id !== excludeActionId)
      .map((s) => s.hierarchyLevel);
    const isHighRisk = await def.isHighRisk(parentId);
    const needs = requiresHierarchyJustification({
      hierarchyLevel: hierarchyLevel ?? null,
      isHighRisk,
      otherLevelsOnParent: otherLevels,
    });
    if (needs && !hierarchyJustificationValid(justification)) {
      throw new BadRequestException(
        immediateActionHttpError('IMMEDIATE_ACTION_032'),
      );
    }
  }

  private applyTypedParentFks(action: ImmediateAction): void {
    if (action.parentType === 'nc') {
      action.nc = { id: action.parentId } as any;
      action.risk = null;
      action.riskId = null;
    } else if (action.parentType === 'risk') {
      action.risk = { id: action.parentId } as any;
      action.riskId = action.parentId;
    }
  }

  private async applyStatusChange(
    action: ImmediateAction,
    params: UpdateActionParams,
    user: { id: string },
  ): Promise<void> {
    if (params.status === ImmediateActionStatus.VERIFIED) {
      throw new BadRequestException(
        immediateActionHttpError('IMMEDIATE_ACTION_031'),
      );
    }
    const previous = action.status;
    action.status = params.status!;

    const now = Date.now();
    if (params.status === ImmediateActionStatus.READY_FOR_VERIFICATION) {
      action.appliedAt = now;
    }
    if (
      params.status === ImmediateActionStatus.REJECTED &&
      previous !== ImmediateActionStatus.REJECTED
    ) {
      const rejectionReason = params.rejectionExplanation?.trim();
      if (!rejectionReason) {
        throw new BadRequestException(
          immediateActionHttpError('IMMEDIATE_ACTION_018'),
        );
      }
      action.rejectionExplanation = rejectionReason;
    }
  }

  private isAssigneeStatusOnlyUpdate(
    action: ImmediateAction,
    userId: string,
    params: UpdateActionParams,
  ): boolean {
    if (action.assignedTo?.id !== userId || params.status === undefined) {
      return false;
    }
    if (params.status !== ImmediateActionStatus.READY_FOR_VERIFICATION) {
      return false;
    }
    return (
      params.description === undefined &&
      params.assigneeUserId === undefined &&
      params.verifierUserId === undefined &&
      params.dueDate === undefined &&
      params.evidenceType === undefined &&
      params.hierarchyLevel === undefined &&
      params.hierarchyJustification === undefined &&
      params.priority === undefined
    );
  }

  async loadAction(
    id: string,
    extraRelations: string[] = [],
  ): Promise<ImmediateAction> {
    const action = await this.actionRepository.findOne({
      where: { id },
      relations: [
        'assignedTo',
        'verifier',
        'verifiedBy',
        'createdBy',
        'evidence',
        'evidence.createdBy',
        'comments',
        'comments.createdBy',
        ...extraRelations,
      ],
    });
    if (!action) {
      throw new NotFoundException(
        immediateActionHttpError('IMMEDIATE_ACTION_005'),
      );
    }
    return action;
  }

  private formatUser(user: User): BaseUserDTO {
    return {
      id: user.id,
      fname: user.fname,
      lname: user.lname,
      email: user.email,
    };
  }

  private formatEvidenceResponse(
    evidence: ImmediateActionEvidence,
  ): ImmediateActionEvidenceResponse {
    return {
      id: evidence.id,
      filename: evidence.filename,
      createdAt: evidence.createdAt,
      createdBy: this.formatUser(evidence.createdBy),
    };
  }

  private formatCommentResponse(
    comment: ImmediateActionComment,
  ): ImmediateActionCommentResponse {
    return {
      id: comment.id,
      text: comment.text,
      type: comment.type,
      createdAt: comment.createdAt,
      createdBy: this.formatUser(comment.createdBy),
    };
  }

  private async createCommentInternal(
    action: ImmediateAction,
    text: string,
    user: { id: string },
    type: ImmediateActionCommentType,
  ): Promise<void> {
    const comment = this.commentRepository.create({
      immediateAction: { id: action.id } as ImmediateAction,
      text,
      type,
      createdBy: { id: user.id } as User,
      createdAt: Date.now(),
    });
    await this.commentRepository.save(comment);
  }
}