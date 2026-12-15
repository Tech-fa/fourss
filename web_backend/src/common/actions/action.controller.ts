import {
  Body,
  Controller,
  Delete,
  Get,
  Logger,
  Param,
  Post,
  Put,
  Query,
  Req,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiConsumes,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { hasPermission } from '../../authentication/permission.decorator';
import {
  immediateActionEvidencePermission,
  immediateActionPermission,
} from '../../permissions/permissions';
import { formatResponse } from '../../util/helper-util';
import {
  CatalogErrorResponseDto,
  UnauthorizedResponseDto,
} from '../../authentication/auth.dto';
import { ActionService } from './action.service';
import {
  ActionResponseDto,
  CreateActionDto,
  ListActionsQueryDto,
  UpdateActionDto,
  UpdateActionStatusDto,
  VerifyActionDto,
} from './dtos';
import { ActionParentRegistry } from './action-parent.registry';
import { ImmediateActionCommonService } from '../immediate-action-common.service';
import { CreateImmediateActionCommentDto } from '../immediate-action.dto';
import { UploadFileBodyDto } from '../../non-conformities/non-conformity.responses';
import { UserIdResponseDto } from '../../user/user.dto';

@ApiTags('Actions')
@Controller('actions')
export class ActionController {
  private readonly logger = new Logger(ActionController.name);

  constructor(
    private readonly actionService: ActionService,
    private readonly parentRegistry: ActionParentRegistry,
    private readonly immediateActionCommonService: ImmediateActionCommonService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List actions the signed-in user may read.' })
  @ApiOkResponse({ type: [ActionResponseDto] })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({
    subject: immediateActionPermission.subject,
    actions: ['read'],
  })
  async list(@Query() query: ListActionsQueryDto, @Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.actionService.listActions(req.user, {
        parentType: query.parentType,
        parentId: query.parentId,
        status: query.status,
        assigneeId: query.assigneeId,
        verifierId: query.verifierId,
        overdue: query.overdue === 'true' || query.overdue === '1',
        page: query.page,
        perPage: query.perPage,
      }),
      res,
      'Actions loaded',
    );
  }

  @Get('parent-types')
  @ApiOperation({ summary: 'List registered action parent types.' })
  @ApiOkResponse({ type: [String] })
  @hasPermission({
    subject: immediateActionPermission.subject,
    actions: ['read'],
  })
  listParentTypes(@Res() res) {
    return formatResponse(
      this.logger,
      Promise.resolve(this.parentRegistry.listTypes()),
      res,
      'Parent types loaded',
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one action by id.' })
  @ApiOkResponse({ type: ActionResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: immediateActionPermission.subject,
    actions: ['read'],
  })
  async getOne(@Param('id') id: string, @Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.actionService.getAction(id, req.user),
      res,
      'Action loaded',
    );
  }

  @Post()
  @ApiOperation({ summary: 'Create an action on a registered parent record.' })
  @ApiBody({ type: CreateActionDto })
  @ApiOkResponse({ type: UserIdResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: immediateActionPermission.subject,
    actions: ['create'],
  })
  async create(@Body() dto: CreateActionDto, @Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.actionService.createAction(
        {
          parentType: dto.parentType,
          parentId: dto.parentId,
          description: dto.description,
          assigneeUserId: dto.assigneeUserId,
          verifierUserId: dto.verifierUserId,
          dueDate: dto.dueDate,
          priority: dto.priority,
          hierarchyLevel: dto.hierarchyLevel,
          hierarchyJustification: dto.hierarchyJustification,
          evidenceType: dto.evidenceType,
        },
        req.user,
      ),
      res,
      'Action created',
    );
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update an open action.' })
  @ApiBody({ type: UpdateActionDto })
  @ApiOkResponse({ description: 'Empty body on success.' })
  @hasPermission({
    subject: immediateActionPermission.subject,
    actions: ['update'],
  })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateActionDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.actionService
        .updateAction(id, dto, req.user)
        .then(() => undefined),
      res,
      'Action updated',
    );
  }

  @Put(':id/status')
  @ApiOperation({
    summary: 'Move an action to open or ready for verification.',
  })
  @ApiBody({ type: UpdateActionStatusDto })
  @hasPermission({
    subject: immediateActionPermission.subject,
    actions: ['update', 'update_own'],
  })
  async updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateActionStatusDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.actionService
        .updateAction(id, { status: dto.status }, req.user)
        .then(() => undefined),
      res,
      'Action status updated',
    );
  }

  @Put(':id/verify')
  @ApiOperation({
    summary: 'Verify or reject an action that is ready for verification.',
  })
  @ApiBody({ type: VerifyActionDto })
  @hasPermission({
    subject: immediateActionPermission.subject,
    actions: ['update'],
  })
  async verify(
    @Param('id') id: string,
    @Body() dto: VerifyActionDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.actionService
        .verifyAction(
          id,
          dto.outcome,
          req.user,
          dto.verificationNote,
          dto.rejectionExplanation,
        )
        .then(() => undefined),
      res,
      'Action verification recorded',
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete an open action.' })
  @hasPermission({
    subject: immediateActionPermission.subject,
    actions: ['delete'],
  })
  async remove(@Param('id') id: string, @Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.immediateActionCommonService
        .deleteImmediateActionById(id, req.user)
        .then(() => undefined),
      res,
      'Action deleted',
    );
  }

  @Post(':id/evidence')
  @ApiOperation({ summary: 'Upload evidence for an action.' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: UploadFileBodyDto })
  @UseInterceptors(FileInterceptor('file'))
  @hasPermission({
    subject: immediateActionEvidencePermission.subject,
    actions: ['create'],
  })
  async uploadEvidence(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.immediateActionCommonService.createImmediateActionEvidence(
        id,
        req.user,
        file,
      ),
      res,
      'Evidence uploaded',
    );
  }

  @Delete(':id/evidence/:evidenceId')
  @ApiOperation({ summary: 'Remove evidence from an action.' })
  @hasPermission({
    subject: immediateActionEvidencePermission.subject,
    actions: ['delete'],
  })
  async deleteEvidence(
    @Param('evidenceId') evidenceId: string,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.immediateActionCommonService
        .deleteImmediateActionEvidence(evidenceId, req.user)
        .then(() => undefined),
      res,
      'Evidence deleted',
    );
  }

  @Post(':id/comments')
  @ApiOperation({ summary: 'Add a comment to an action.' })
  @ApiBody({ type: CreateImmediateActionCommentDto })
  @hasPermission({
    subject: immediateActionPermission.subject,
    actions: ['update'],
  })
  async addComment(
    @Param('id') id: string,
    @Body() dto: CreateImmediateActionCommentDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.immediateActionCommonService.createImmediateActionComment(
        id,
        dto.text,
        req.user,
      ),
      res,
      'Comment added',
    );
  }
}