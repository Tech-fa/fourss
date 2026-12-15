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
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBadRequestResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Response } from 'express';
import { UnauthorizedResponseDto } from '../authentication/auth.dto';
import { hasPermission } from '../authentication/permission.decorator';
import { psychosocialSurveysPermission } from '../permissions/permissions';
import { formatResponse } from '../util/helper-util';
import {
  CreatePsySurveyDto,
  CreatePsyTemplateDto,
  IdResponseDto,
  SubmitPsyResponseDto,
  UpdatePsySurveyDto,
  UpdatePsyTemplateDto,
} from './dtos';
import { PsychosocialSurveyService } from './psychosocial-survey.service';

@ApiTags('Psychosocial surveys')
@ApiBearerAuth()
@Controller()
export class PsychosocialSurveyController {
  private readonly logger = new Logger(PsychosocialSurveyController.name);

  constructor(private readonly service: PsychosocialSurveyService) {}

  @Get('psychosocial-surveys/templates')
  @ApiOperation({ summary: 'List psychosocial survey templates.' })
  @ApiOkResponse({ description: 'Templates returned.' })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({
    subject: psychosocialSurveysPermission.subject,
    actions: ['read'],
  })
  async listTemplates(@Res() res: Response) {
    return formatResponse(
      this.logger,
      this.service.listTemplates(),
      res,
      'Templates listed',
    );
  }

  @Get('psychosocial-surveys/templates/:id')
  @ApiOperation({ summary: 'Get one psychosocial survey template with dimensions.' })
  @hasPermission({
    subject: psychosocialSurveysPermission.subject,
    actions: ['read'],
  })
  async getTemplate(@Param('id') id: string, @Res() res: Response) {
    return formatResponse(this.logger, this.service.getTemplate(id), res, 'Template');
  }

  @Post('psychosocial-surveys/templates')
  @ApiOperation({ summary: 'Create a psychosocial survey template.' })
  @ApiOkResponse({ type: IdResponseDto })
  @hasPermission({
    subject: psychosocialSurveysPermission.subject,
    actions: ['create'],
  })
  async createTemplate(
    @Body() dto: CreatePsyTemplateDto,
    @Req() req,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.service.createTemplate(dto, req.user),
      res,
      'Template created',
    );
  }

  @Put('psychosocial-surveys/templates/:id')
  @ApiOperation({ summary: 'Update a template that is not used by a survey.' })
  @hasPermission({
    subject: psychosocialSurveysPermission.subject,
    actions: ['update'],
  })
  async updateTemplate(
    @Param('id') id: string,
    @Body() dto: UpdatePsyTemplateDto,
    @Req() req,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.service.updateTemplate(id, dto, req.user),
      res,
      'Template updated',
    );
  }

  @Delete('psychosocial-surveys/templates/:id')
  @ApiOperation({ summary: 'Delete a template that is not used by a survey.' })
  @hasPermission({
    subject: psychosocialSurveysPermission.subject,
    actions: ['delete'],
  })
  async deleteTemplate(@Param('id') id: string, @Res() res: Response) {
    return formatResponse(
      this.logger,
      this.service.deleteTemplate(id),
      res,
      'Template deleted',
    );
  }

  @Post('psychosocial-surveys/templates/:id/copy')
  @ApiOperation({ summary: 'Copy a template so it can be edited.' })
  @hasPermission({
    subject: psychosocialSurveysPermission.subject,
    actions: ['create'],
  })
  async copyTemplate(@Param('id') id: string, @Req() req, @Res() res: Response) {
    return formatResponse(
      this.logger,
      this.service.copyTemplate(id, req.user),
      res,
      'Template copied',
    );
  }

  @Get('psychosocial-surveys')
  @ApiOperation({ summary: 'List psychosocial surveys.' })
  @hasPermission({
    subject: psychosocialSurveysPermission.subject,
    actions: ['read'],
  })
  async listSurveys(@Req() req, @Res() res: Response) {
    return formatResponse(
      this.logger,
      this.service.listSurveys(req.user),
      res,
      'Surveys listed',
    );
  }

  @Get('psychosocial-surveys/signals')
  @ApiOperation({ summary: 'List survey signals for hazards and assessments.' })
  @ApiQuery({ name: 'hazardTypeId', required: false })
  @ApiQuery({ name: 'teamId', required: false, type: Number })
  @ApiQuery({ name: 'siteId', required: false, type: Number })
  @hasPermission({
    subject: psychosocialSurveysPermission.subject,
    actions: ['read'],
  })
  async listSignals(
    @Query('hazardTypeId') hazardTypeId: string | undefined,
    @Query('teamId') teamId: string | undefined,
    @Query('siteId') siteId: string | undefined,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.service.listSignals({
        hazardTypeId,
        teamId: teamId ? +teamId : undefined,
        siteId: siteId ? +siteId : undefined,
      }),
      res,
      'Signals',
    );
  }

  @Get('psychosocial-surveys/:id')
  @ApiOperation({ summary: 'Get one psychosocial survey.' })
  @hasPermission({
    subject: psychosocialSurveysPermission.subject,
    actions: ['read'],
  })
  async getSurvey(@Param('id') id: string, @Res() res: Response) {
    return formatResponse(this.logger, this.service.getSurvey(id), res, 'Survey');
  }

  @Post('psychosocial-surveys')
  @ApiOperation({ summary: 'Create a draft psychosocial survey.' })
  @hasPermission({
    subject: psychosocialSurveysPermission.subject,
    actions: ['create'],
  })
  async createSurvey(
    @Body() dto: CreatePsySurveyDto,
    @Req() req,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.service.createSurvey(dto, req.user),
      res,
      'Survey created',
    );
  }

  @Put('psychosocial-surveys/:id')
  @ApiOperation({ summary: 'Update a draft psychosocial survey.' })
  @hasPermission({
    subject: psychosocialSurveysPermission.subject,
    actions: ['update'],
  })
  async updateSurvey(
    @Param('id') id: string,
    @Body() dto: UpdatePsySurveyDto,
    @Req() req,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.service.updateSurvey(id, dto, req.user),
      res,
      'Survey updated',
    );
  }

  @Delete('psychosocial-surveys/:id')
  @ApiOperation({ summary: 'Delete a psychosocial survey.' })
  @hasPermission({
    subject: psychosocialSurveysPermission.subject,
    actions: ['delete'],
  })
  async deleteSurvey(@Param('id') id: string, @Res() res: Response) {
    return formatResponse(
      this.logger,
      this.service.deleteSurvey(id),
      res,
      'Survey deleted',
    );
  }

  @Post('psychosocial-surveys/:id/open')
  @ApiOperation({ summary: 'Open a survey and invite the audience.' })
  @hasPermission({
    subject: psychosocialSurveysPermission.subject,
    actions: ['update'],
  })
  async openSurvey(@Param('id') id: string, @Req() req, @Res() res: Response) {
    return formatResponse(
      this.logger,
      this.service.openSurvey(id, req.user),
      res,
      'Survey opened',
    );
  }

  @Post('psychosocial-surveys/:id/close')
  @ApiOperation({ summary: 'Close a survey and compute signals.' })
  @hasPermission({
    subject: psychosocialSurveysPermission.subject,
    actions: ['update'],
  })
  async closeSurvey(@Param('id') id: string, @Req() req, @Res() res: Response) {
    return formatResponse(
      this.logger,
      this.service.closeSurvey(id, req.user),
      res,
      'Survey closed',
    );
  }

  @Get('psychosocial-surveys/:id/results')
  @ApiOperation({ summary: 'Read aggregated dimension indices by site or team.' })
  @ApiQuery({ name: 'groupBy', enum: ['site', 'team'] })
  @hasPermission({
    subject: psychosocialSurveysPermission.subject,
    actions: ['read'],
  })
  async getResults(
    @Param('id') id: string,
    @Query('groupBy') groupBy: 'site' | 'team',
    @Req() req,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.service.getResults(id, groupBy ?? 'team', req.user),
      res,
      'Results',
    );
  }

  @Get('me/surveys')
  @ApiOperation({ summary: 'List open survey invitations for the signed-in user.' })
  @ApiOkResponse({ description: 'Open invitations.' })
  async mySurveys(@Req() req, @Res() res: Response) {
    return formatResponse(
      this.logger,
      this.service.getMySurveys(req.user.id),
      res,
      'My surveys',
    );
  }

  @Get('surveys/:id/questions')
  @ApiOperation({ summary: 'Load questions for an invited respondent.' })
  async surveyQuestions(@Param('id') id: string, @Req() req, @Res() res: Response) {
    return formatResponse(
      this.logger,
      this.service.getSurveyQuestions(id, req.user.id),
      res,
      'Questions',
    );
  }

  @Post('surveys/:id/responses')
  @ApiOperation({ summary: 'Submit one anonymous survey response.' })
  @ApiBadRequestResponse({ description: 'Invalid answers or no invitation.' })
  async submitResponse(
    @Param('id') id: string,
    @Body() dto: SubmitPsyResponseDto,
    @Req() req,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.service.submitResponse(id, req.user.id, dto),
      res,
      'Response saved',
    );
  }
}