import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Logger,
  Param,
  Post,
  Put,
  Query,
  Res,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { hasPermission } from '../authentication/permission.decorator';
import { remindersPermission } from '../permissions/permissions';
import { formatResponse } from '../util/helper-util';
import { EscalationService } from './escalation.service';
import {
  ReminderSentQueryDto,
  SaveReminderEscalationDto,
  SaveReminderRuleDto,
} from './reminder.dto';
import type { ReminderSource } from './reminder.logic';
import { REMINDER_SOURCES, ReminderService } from './reminder.service';

@ApiTags('Reminders')
@ApiBearerAuth()
@Controller('reminders')
export class ReminderController {
  private readonly logger = new Logger(ReminderController.name);

  constructor(
    private readonly reminders: ReminderService,
    private readonly escalations: EscalationService,
    @Inject(REMINDER_SOURCES)
    private readonly sources: ReminderSource[],
  ) {}

  @Get('catalog')
  @ApiOperation({ summary: 'List reminder record types, dates, people, and statuses.' })
  @hasPermission({ subject: remindersPermission.subject, actions: ['read'] })
  catalog(@Res() res: Response) {
    return formatResponse(
      this.logger,
      Promise.resolve(this.reminders.getCatalog()),
      res,
      'GET reminders/catalog',
    );
  }

  @Get('rules')
  @ApiOperation({ summary: 'List reminder rules.' })
  @hasPermission({ subject: remindersPermission.subject, actions: ['read'] })
  list(@Res() res: Response) {
    return formatResponse(
      this.logger,
      this.reminders.list(),
      res,
      'GET reminders/rules',
    );
  }

  @Post('rules')
  @ApiOperation({ summary: 'Create a reminder rule.' })
  @hasPermission({ subject: remindersPermission.subject, actions: ['create'] })
  create(@Body() dto: SaveReminderRuleDto, @Res() res: Response) {
    return formatResponse(
      this.logger,
      this.reminders.create(dto),
      res,
      'POST reminders/rules',
    );
  }

  @Put('rules/:id')
  @ApiOperation({ summary: 'Update a reminder rule.' })
  @hasPermission({ subject: remindersPermission.subject, actions: ['update'] })
  update(
    @Param('id') id: string,
    @Body() dto: SaveReminderRuleDto,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.reminders.update(id, dto),
      res,
      'PUT reminders/rules/:id',
    );
  }

  @Delete('rules/:id')
  @ApiOperation({ summary: 'Delete a reminder rule.' })
  @hasPermission({ subject: remindersPermission.subject, actions: ['delete'] })
  remove(@Param('id') id: string, @Res() res: Response) {
    return formatResponse(
      this.logger,
      this.reminders.remove(id),
      res,
      'DELETE reminders/rules/:id',
    );
  }

  @Get('escalations')
  @ApiOperation({ summary: 'List reminder escalation rules.' })
  @hasPermission({ subject: remindersPermission.subject, actions: ['read'] })
  listEscalations(@Res() res: Response) {
    return formatResponse(
      this.logger,
      this.escalations.list(),
      res,
      'GET reminders/escalations',
    );
  }

  @Post('escalations')
  @ApiOperation({ summary: 'Create a reminder escalation rule.' })
  @hasPermission({ subject: remindersPermission.subject, actions: ['create'] })
  createEscalation(@Body() dto: SaveReminderEscalationDto, @Res() res: Response) {
    return formatResponse(
      this.logger,
      this.escalations.create(dto, this.sources),
      res,
      'POST reminders/escalations',
    );
  }

  @Put('escalations/:id')
  @ApiOperation({ summary: 'Update a reminder escalation rule.' })
  @hasPermission({ subject: remindersPermission.subject, actions: ['update'] })
  updateEscalation(
    @Param('id') id: string,
    @Body() dto: SaveReminderEscalationDto,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.escalations.update(id, dto, this.sources),
      res,
      'PUT reminders/escalations/:id',
    );
  }

  @Delete('escalations/:id')
  @ApiOperation({ summary: 'Delete a reminder escalation rule.' })
  @hasPermission({ subject: remindersPermission.subject, actions: ['delete'] })
  removeEscalation(@Param('id') id: string, @Res() res: Response) {
    return formatResponse(
      this.logger,
      this.escalations.remove(id),
      res,
      'DELETE reminders/escalations/:id',
    );
  }

  @Get('sent')
  @ApiOperation({ summary: 'List reminder and escalation sends for administrators.' })
  @hasPermission({ subject: remindersPermission.subject, actions: ['read'] })
  listSent(@Query() query: ReminderSentQueryDto, @Res() res: Response) {
    return formatResponse(
      this.logger,
      this.reminders.listSent(query),
      res,
      'GET reminders/sent',
    );
  }
}