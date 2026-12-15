import { Controller, Get, Logger, Query, Req, Res } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { hasPermission } from '../authentication/permission.decorator';
import { inboxPermission } from '../permissions/permissions';
import { formatResponse } from '../util/helper-util';
import { InboxListResponseDto, InboxSummaryResponseDto } from './dtos';
import { InboxService } from './inbox.service';
import type { InboxKind } from './inbox-source.registry';

@ApiTags('Inbox')
@ApiBearerAuth()
@Controller('inbox')
export class InboxController {
  private readonly logger = new Logger(InboxController.name);

  constructor(private readonly inbox: InboxService) {}

  @Get()
  @ApiOperation({ summary: 'List inbox items for the signed-in user.' })
  @ApiQuery({ name: 'kind', required: false })
  @ApiQuery({ name: 'due', required: false, enum: ['overdue', 'due_soon'] })
  @ApiQuery({ name: 'days_soon', required: false, type: Number })
  @ApiResponse({ status: 200, type: InboxListResponseDto })
  @hasPermission({ subject: inboxPermission.subject, actions: ['read'] })
  list(
    @Res() res: Response,
    @Req() req: Request & { user: { id: string } },
    @Query('kind') kind?: InboxKind,
    @Query('due') due?: 'overdue' | 'due_soon',
    @Query('days_soon') daysSoon?: string,
  ) {
    const days =
      daysSoon != null && daysSoon !== '' ? Number(daysSoon) : undefined;
    return formatResponse(
      this.logger,
      this.inbox
        .list(req.user.id, {
          kind,
          due,
          daysSoon: Number.isFinite(days) ? days : undefined,
        })
        .then((items) => ({ items })),
      res,
      'GET inbox',
    );
  }

  @Get('summary')
  @ApiOperation({ summary: 'Count inbox items by urgency for the signed-in user.' })
  @ApiQuery({ name: 'days_soon', required: false, type: Number })
  @ApiResponse({ status: 200, type: InboxSummaryResponseDto })
  @hasPermission({ subject: inboxPermission.subject, actions: ['read'] })
  summary(
    @Res() res: Response,
    @Req() req: Request & { user: { id: string } },
    @Query('days_soon') daysSoon?: string,
  ) {
    const days =
      daysSoon != null && daysSoon !== '' ? Number(daysSoon) : undefined;
    return formatResponse(
      this.logger,
      this.inbox.summary(req.user.id, {
        daysSoon: Number.isFinite(days) ? days : undefined,
      }),
      res,
      'GET inbox/summary',
    );
  }
}