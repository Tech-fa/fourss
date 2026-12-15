import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Put,
  Delete,
  Res,
  Req,
  Query,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  RiskSettingDto,
  RiskFactorDto,
  RiskRangeDto,
  ActivityDto,
  RiskAssessmentDto,
  RiskDto,
  CreateRiskImmediateActionDto,
  UpdateRiskImmediateActionDto,
  UpdateRiskStatusDto,
  CreateRiskSettingDto,
  CreateRiskTypeDto,
  UpdateRiskTypeDto,
  AssignRpnDto,
  CreateRiskControlDto,
  UpdateRiskControlDto,
} from './dtos';
import { formatResponse } from '../util/helper-util';
import { Logger } from '@nestjs/common';
import { RiskService } from './risk.service';
import { PaginationDto } from '../common/pagination';
import { hasPermission } from '../authentication/permission.decorator';
import { FileInterceptor } from '@nestjs/platform-express';
import { uploadLimits } from '../common/upload-limits';
import {
  riskActivityPermission,
  riskAssessmentPermission,
  riskFactorPermission,
  riskOperationalControlPermission,
  riskPermission,
  riskRangePermission,
  riskSettingPermission,
  riskTypesPermission,
} from '../permissions/permissions';
import {
  CreateImmediateActionCommentDto,
  UpdateImmediateActionStatusDto,
} from '../common/immediate-action.dto';
import { PsychosocialSurveyService } from '../psychosocial-survey/psychosocial-survey.service';

@ApiTags('Risks')
@ApiBearerAuth()
@Controller('risks')
export class RiskController {
  private readonly logger = new Logger(RiskController.name);
  constructor(
    private readonly riskService: RiskService,
    private readonly psychosocialSurveys: PsychosocialSurveyService,
  ) {}

  @Get('settings')
  @hasPermission({ subject: riskSettingPermission.subject, actions: ['read'] })
  async findAll(
    @Query('teamId') teamId: string,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.riskService.findAllSettings(teamId ? +teamId : undefined),
      res,
      'Risk settings fetched successfully',
    );
  }

  @Get('settings/:id')
  @hasPermission({ subject: riskSettingPermission.subject, actions: ['read'] })
  async findOne(@Param('id') id: string, @Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.riskService.viewSetting(id),
      res,
      `Risk setting ${id} fetched`,
    );
  }

  @Post('settings') 
  @hasPermission({ subject: riskSettingPermission.subject, actions: ['create'] })
  async create(@Body() createSetting: CreateRiskSettingDto, @Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.riskService.createSetting(createSetting),
      res,
      'Risk setting created successfully',
    );
  }

  @Put('settings/:id')
  @hasPermission({ subject: riskSettingPermission.subject, actions: ['update'] })
  async update(
    @Param('id') id: string,
    @Body() updateSetting: CreateRiskSettingDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.riskService.updateSetting(id, updateSetting),
      res,
      'Risk setting updated successfully',
    );
  }

  @Delete('settings/:id')
  @hasPermission({ subject: riskSettingPermission.subject, actions: ['delete'] })
  async remove(@Param('id') id: string, @Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.riskService.removeSetting(id),
      res,
      'Risk setting deleted successfully',
    );
  }

  @Get('factors')
  @hasPermission({ subject: riskFactorPermission.subject, actions: ['read'] })
  async findAllFactors(@Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.riskService.findAllFactors(),
      res,
      'Risk factors fetched successfully',
    );
  }

  @Post('factors')
  @hasPermission({ subject: riskFactorPermission.subject, actions: ['create'] })
  async createFactor(
    @Body() createFactor: RiskFactorDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.riskService.createFactor(createFactor, req.user),
      res,
      'Risk factor created successfully',
    );
  }

  @Put('factors/:id')
  @hasPermission({ subject: riskFactorPermission.subject, actions: ['update'] })
  async updateFactor(
    @Param('id') id: string,
    @Body() updateFactor: RiskFactorDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.riskService.updateFactor(id, updateFactor, req.user),
      res,
      `Risk factor ${id} updated successfully`,
    );
  }

  @Delete('factors/:id')
  @hasPermission({ subject: riskFactorPermission.subject, actions: ['delete'] })
  async removeFactor(@Param('id') id: string, @Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.riskService.removeFactorSoft(id),
      res,
      `Risk factor ${id} deleted successfully`,
    );
  }

  @Get('factors/:id')
  @hasPermission({ subject: riskFactorPermission.subject, actions: ['read'] })
  async findFactor(@Param('id') id: string, @Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.riskService.findFactor(id),
      res,
      `Risk factor ${id} fetched successfully`,
    );
  }

  @Get('ranges')
  @hasPermission({ subject: riskRangePermission.subject, actions: ['read'] })
  async findAllRanges(@Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.riskService.findAllRanges(),
      res,
      'Risk ranges fetched successfully',
    );
  }

  @Get('ranges/:id')
  @hasPermission({ subject: riskRangePermission.subject, actions: ['read'] })
  async findRange(@Param('id') id: string, @Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.riskService.findRange(id),
      res,
      `Risk range ${id} fetched`,
    );
  }

  @Post('ranges')
  @hasPermission({ subject: riskRangePermission.subject, actions: ['create'] })
  async createRange(@Body() createRange: RiskRangeDto, @Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.riskService.createRange(createRange),
      res,
      'Risk range created successfully',
    );
  }

  @Put('ranges/:id')
  @hasPermission({ subject: riskRangePermission.subject, actions: ['update'] })
  async updateRange(
    @Param('id') id: string,
    @Body() updateRange: RiskRangeDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.riskService.updateRange(id, updateRange),
      res,
      `Risk range ${id} updated successfully`,
    );
  }

  @Delete('ranges/:id')
  @hasPermission({ subject: riskRangePermission.subject, actions: ['delete'] })
  async removeRange(@Param('id') id: string, @Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.riskService.removeRangeSoft(id),
      res,
      `Risk range ${id} deleted successfully`,
    );
  }

  // Risk Type endpoints
  @Get('types')
  @hasPermission({ subject: riskTypesPermission.subject, actions: ['read'] })
  async findAllRiskTypes(
    @Res() res,
    @Req() req,
    @Query() filter?: { [key: string]: string },
  ) {
    return formatResponse(
      this.logger,
      this.riskService.findAllRiskTypes(req.user, filter),
      res,
      'Risk types fetched successfully',
    );
  }

  @Get('types/:id')
  @hasPermission({ subject: riskTypesPermission.subject, actions: ['read'] })
  async findRiskType(@Param('id') id: string, @Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.riskService.findOneRiskType(id, req.user),
      res,
      `Risk type ${id} fetched successfully`,
    );
  }

  @Post('types')
  @hasPermission({ subject: riskTypesPermission.subject, actions: ['create'] })
  async createRiskType(
    @Body() createRiskTypeDto: CreateRiskTypeDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.riskService.createRiskType(createRiskTypeDto, req.user),
      res,
      'Risk type created successfully',
    );
  }

  @Put('types/:id')
  @hasPermission({ subject: riskTypesPermission.subject, actions: ['update'] })
  async updateRiskType(
    @Param('id') id: string,
    @Body() updateRiskTypeDto: UpdateRiskTypeDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.riskService.updateRiskType(id, updateRiskTypeDto, req.user),
      res,
      `Risk type ${id} updated successfully`,
    );
  }

  @Delete('types/:id')
  @hasPermission({ subject: riskTypesPermission.subject, actions: ['delete'] })
  async deleteRiskType(@Param('id') id: string, @Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.riskService.deleteRiskType(id, req.user),
      res,
      `Risk type ${id} deleted successfully`,
    );
  }

  // Activity endpoints
  @Get('activities')
  @hasPermission({ subject: riskActivityPermission.subject, actions: ['read'] })
  async findAllActivities(@Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.riskService.findAllActivities(
        req.query.organizationUnitId,
      ),
      res,
      'Activities fetched successfully',
    );
  }

  @Get('activities/:id')
  @hasPermission({ subject: riskActivityPermission.subject, actions: ['read'] })
  async findActivity(@Param('id') id: string, @Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.riskService.findActivity(id),
      res,
      `Activity ${id} fetched successfully`,
    );
  }

  @Post('activities')
  @hasPermission({ subject: riskActivityPermission.subject, actions: ['create'] })
  async createActivity(
    @Body() createActivity: ActivityDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.riskService.createActivity(createActivity, req.user),
      res,
      'Activity created successfully',
    );
  }

  @Put('activities/:id')
  @hasPermission({ subject: riskActivityPermission.subject, actions: ['update'] })
  async updateActivity(
    @Param('id') id: string,
    @Body() updateActivity: ActivityDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.riskService.updateActivity(id, updateActivity, req.user),
      res,
      `Activity ${id} updated successfully`,
    );
  }

  @Delete('activities/:id')
  @hasPermission({ subject: riskActivityPermission.subject, actions: ['delete'] })
  async removeActivity(@Param('id') id: string, @Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.riskService.removeActivity(id),
      res,
      `Activity ${id} deleted successfully`,
    );
  }

  // Risk Assessment endpoints
  @Get('assessments')
  @hasPermission({ subject: riskAssessmentPermission.subject, actions: ['read'] })
  async findAllRiskAssessments(
    @Res() res,
    @Req() req,
    @Query() paginationDto: PaginationDto,
    @Query() filterDto: any,
  ) {
    return formatResponse(
      this.logger,
      this.riskService.findAllRiskAssessments(
        req.user,
        paginationDto,
        filterDto,
      ),
      res,
      'Risk assessments fetched successfully',
    );
  }

  @Get('assessments/:id')
  @hasPermission({ subject: riskAssessmentPermission.subject, actions: ['read'] })
  async findRiskAssessment(@Param('id') id: string, @Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.riskService.findRiskAssessment(id, req.user),
      res,
      `Risk assessment ${id} fetched successfully`,
    );
  }

  @Post('assessments')
  @hasPermission({ subject: riskAssessmentPermission.subject, actions: ['create'] })
  async createRiskAssessment(
    @Body() createAssessment: RiskAssessmentDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.riskService.createRiskAssessment(createAssessment, req.user),
      res,
      'Risk assessment created successfully',
    );
  }

  @Put('assessments/:id')
  @hasPermission({ subject: riskAssessmentPermission.subject, actions: ['update'] })
  async updateRiskAssessment(
    @Param('id') id: string,
    @Body() updateAssessment: RiskAssessmentDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.riskService.updateRiskAssessment(id, updateAssessment, req.user),
      res,
      `Risk assessment ${id} updated successfully`,
    );
  }

  @Delete('assessments/:id')
  @hasPermission({ subject: riskAssessmentPermission.subject, actions: ['delete'] })
  async removeRiskAssessment(@Param('id') id: string, @Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.riskService.removeRiskAssessment(id, req.user),
      res,
      `Risk assessment ${id} deleted successfully`,
    );
  }

  // Risk endpoints
  @Get('assessments/:id/risks')
  @hasPermission({ subject: riskPermission.subject, actions: ['read'] })
  async findAllRisks(
    @Res() res,
    @Req() req,
    @Query() paginationDto: PaginationDto,
    @Query() filterDto: any,
  ) {
    return formatResponse(
      this.logger,
      this.riskService.findAllRisks(
        req.user,
        req.params.id,
        paginationDto,
        filterDto,
      ),
      res,
      'Risks fetched successfully',
    );
  }

  @Get('assessments/:id/risks/:riskId')
  @hasPermission({ subject: riskPermission.subject, actions: ['read'] })
  async findRisk(@Param('riskId') riskId: string, @Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.riskService.findRisk(riskId, req.user),
      res,
      `Risk ${riskId} fetched successfully`,
    );
  }

  @Post('assessments/:id/risks')
  @hasPermission({ subject: riskPermission.subject, actions: ['create'] })
  async createRisk(@Body() createRisk: RiskDto, @Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.riskService.createRisk(req.params.id, createRisk, req.user),
      res,
      'Risk created successfully',
    );
  }

  @Put('assessments/:id/risks/:riskId')
  @hasPermission({ subject: riskPermission.subject, actions: ['update'] })
  async updateRisk(
    @Param('riskId') riskId: string,
    @Body() updateRisk: RiskDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.riskService.updateRisk(req.params.id, riskId, updateRisk, req.user),
      res,
      `Risk ${riskId} updated successfully`,
    );
  }

  @Delete('assessments/:id/risks/:riskId')
  @hasPermission({ subject: riskPermission.subject, actions: ['delete'] })
  async removeRisk(@Param('riskId') riskId: string, @Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.riskService.removeRisk(riskId, req.user),
      res,
      `Risk ${riskId} deleted successfully`,
    );
  }

  @Put('assessments/:id/risks/:riskId/rpn')
  @ApiOperation({ summary: 'Assign inherent, current or residual score' })
  @hasPermission({ subject: riskPermission.subject, actions: ['assign_rpn'] })
  async assignRpn(
    @Param('riskId') riskId: string,
    @Body()
    rpnData: AssignRpnDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.riskService.assignRpn(req.params.id, riskId, rpnData, req.user),
      res,
      'Risk score saved',
    );
  }

  @Get('assessments/:id/risks/:riskId/controls')
  @ApiOperation({ summary: 'List existing controls for a risk' })
  @hasPermission({ subject: riskPermission.subject, actions: ['read'] })
  async listRiskControls(
    @Param('id') assessmentId: string,
    @Param('riskId') riskId: string,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.riskService.listRiskControls(assessmentId, riskId, req.user),
      res,
      'Risk controls fetched successfully',
    );
  }

  @Post('assessments/:id/risks/:riskId/controls')
  @ApiOperation({ summary: 'Create an existing control on a risk' })
  @hasPermission({ subject: riskPermission.subject, actions: ['update'] })
  async createRiskControl(
    @Param('id') assessmentId: string,
    @Param('riskId') riskId: string,
    @Body() dto: CreateRiskControlDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.riskService.createRiskControl(assessmentId, riskId, dto, req.user),
      res,
      'Risk control created successfully',
    );
  }

  @Put('assessments/:id/risks/:riskId/controls/:controlId')
  @ApiOperation({ summary: 'Update an existing control' })
  @hasPermission({ subject: riskPermission.subject, actions: ['update'] })
  async updateRiskControl(
    @Param('id') assessmentId: string,
    @Param('riskId') riskId: string,
    @Param('controlId') controlId: string,
    @Body() dto: UpdateRiskControlDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.riskService.updateRiskControl(
        assessmentId,
        riskId,
        controlId,
        dto,
        req.user,
      ),
      res,
      'Risk control updated successfully',
    );
  }

  @Delete('assessments/:id/risks/:riskId/controls/:controlId')
  @ApiOperation({ summary: 'Delete an existing control' })
  @hasPermission({ subject: riskPermission.subject, actions: ['update'] })
  async deleteRiskControl(
    @Param('id') assessmentId: string,
    @Param('riskId') riskId: string,
    @Param('controlId') controlId: string,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.riskService.deleteRiskControl(
        assessmentId,
        riskId,
        controlId,
        req.user,
      ),
      res,
      'Risk control deleted successfully',
    );
  }

  @Put('assessments/:id/risks/:riskId/status')
  @hasPermission({ subject: riskPermission.subject, actions: ['update'] })
  async updateRiskStatus(
    @Param('riskId') riskId: string,
    @Body() updateStatus: UpdateRiskStatusDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.riskService.updateRiskStatus(riskId, updateStatus.status, req.user),
      res,
      `Risk ${riskId} status updated successfully`,
    );
  }

  // Risk immediate action endpoints
  @Get('assessments/:id/risks/:riskId/immediate-actions')
  @hasPermission({
    subject: riskOperationalControlPermission.subject,
    actions: ['read'],
  })
  async findAllRiskImmediateActions(
    @Param('riskId') riskId: string,
    @Query() filter: any,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.riskService.findAllRiskImmediateActions(riskId, req.user, filter),
      res,
      'Action items fetched successfully',
    );
  }

  @Get('assessments/:id/risks/:riskId/immediate-actions/:actionId')
  @hasPermission({
    subject: riskOperationalControlPermission.subject,
    actions: ['read'],
  })
  async findRiskImmediateAction(
    @Param('actionId') actionId: string,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.riskService.findRiskImmediateAction(actionId, req.user),
      res,
      `Action item ${actionId} fetched successfully`,
    );
  }

  @Post('assessments/:id/risks/:riskId/immediate-actions')
  @hasPermission({
    subject: riskOperationalControlPermission.subject,
    actions: ['create'],
  })
  async createRiskImmediateAction(
    @Param('riskId') riskId: string,
    @Body() createAction: CreateRiskImmediateActionDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.riskService.createRiskImmediateAction(
        riskId,
        createAction,
        req.user,
      ),
      res,
      'Action item created successfully',
    );
  }

  @Put('assessments/:id/risks/:riskId/immediate-actions/:actionId')
  @hasPermission({
    subject: riskOperationalControlPermission.subject,
    actions: ['update'],
  })
  async updateRiskImmediateAction(
    @Param('actionId') actionId: string,
    @Body() updateAction: UpdateRiskImmediateActionDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.riskService.updateRiskImmediateAction(
        actionId,
        updateAction,
        req.user,
      ),
      res,
      `Action item ${actionId} updated successfully`,
    );
  }

  @Put('assessments/:id/risks/:riskId/immediate-actions/:actionId/status')
  @hasPermission({
    subject: riskOperationalControlPermission.subject,
    actions: ['update'],
  })
  async updateRiskImmediateActionStatus(
    @Param('actionId') actionId: string,
    @Body() updateStatus: UpdateImmediateActionStatusDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.riskService.updateRiskImmediateActionStatus(
        actionId,
        updateStatus,
        req.user,
      ),
      res,
      `Action item ${actionId} status updated successfully`,
    );
  }

  @Delete('assessments/:id/risks/:riskId/immediate-actions/:actionId')
  @hasPermission({
    subject: riskOperationalControlPermission.subject,
    actions: ['delete'],
  })
  async removeRiskImmediateAction(
    @Param('actionId') actionId: string,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.riskService.removeRiskImmediateAction(actionId, req.user),
      res,
      `Action item ${actionId} deleted successfully`,
    );
  }

  @Post('assessments/:id/risks/:riskId/immediate-actions/:actionId/evidence')
  @hasPermission({
    subject: riskOperationalControlPermission.subject,
    actions: ['update'],
  })
  @UseInterceptors(FileInterceptor('file', { limits: uploadLimits() }))
  async createRiskImmediateActionEvidence(
    @Param('actionId') actionId: string,
    @UploadedFile() file: any,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.riskService.createRiskImmediateActionEvidence(
        actionId,
        file,
        req.user,
      ),
      res,
      'Action item evidence uploaded successfully',
    );
  }

  @Delete(
    'assessments/:id/risks/:riskId/immediate-actions/:actionId/evidence/:evidenceId',
  )
  @hasPermission({
    subject: riskOperationalControlPermission.subject,
    actions: ['update'],
  })
  async removeRiskImmediateActionEvidence(
    @Param('evidenceId') evidenceId: string,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.riskService.removeRiskImmediateActionEvidence(evidenceId, req.user),
      res,
      'Action item evidence deleted successfully',
    );
  }

  @Post(
    'assessments/:id/risks/:riskId/immediate-actions/:actionId/comments',
  )
  @hasPermission({
    subject: riskOperationalControlPermission.subject,
    actions: ['update'],
  })
  async createRiskImmediateActionComment(
    @Param('actionId') actionId: string,
    @Body() dto: CreateImmediateActionCommentDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.riskService.createRiskImmediateActionComment(
        actionId,
        dto.text,
        req.user,
      ),
      res,
      'Action item comment created successfully',
    );
  }

  @Delete(
    'assessments/:id/risks/:riskId/immediate-actions/:actionId/comments/:commentId',
  )
  @hasPermission({
    subject: riskOperationalControlPermission.subject,
    actions: ['update'],
  })
  async removeRiskImmediateActionComment(
    @Param('commentId') commentId: string,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.riskService
        .removeRiskImmediateActionComment(commentId, req.user)
        .then(() => ({ success: true })),
      res,
      'Action item comment deleted successfully',
    );
  }

  @Get('assessments/:id/survey-signals')
  @hasPermission({
    subject: riskAssessmentPermission.subject,
    actions: ['read'],
  })
  async listLinkedSurveySignals(@Param('id') id: string, @Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.psychosocialSurveys.listAssessmentSurveySignals(id),
      res,
      'Linked survey signals',
    );
  }

  @Get('assessments/:id/survey-inputs')
  @hasPermission({
    subject: riskAssessmentPermission.subject,
    actions: ['read'],
  })
  async listSurveyInputSignals(@Param('id') id: string, @Res() res) {
    return formatResponse(
      this.logger,
      this.riskService.listAssessmentSurveyInputs(id),
      res,
      'Survey input signals',
    );
  }

  @Post('assessments/:id/survey-signals/:signalId')
  @hasPermission({
    subject: riskAssessmentPermission.subject,
    actions: ['update'],
  })
  async linkSurveySignal(
    @Param('id') id: string,
    @Param('signalId') signalId: string,
    @Req() req,
    @Res() res,
  ) {
    return formatResponse(
      this.logger,
      this.psychosocialSurveys.linkSignalToAssessment(id, signalId, req.user),
      res,
      'Survey signal linked',
    );
  }

  @Delete('assessments/:id/survey-signals/:signalId')
  @hasPermission({
    subject: riskAssessmentPermission.subject,
    actions: ['update'],
  })
  async unlinkSurveySignal(
    @Param('id') id: string,
    @Param('signalId') signalId: string,
    @Req() req,
    @Res() res,
  ) {
    return formatResponse(
      this.logger,
      this.psychosocialSurveys.unlinkSignalFromAssessment(
        id,
        signalId,
        req.user,
      ),
      res,
      'Survey signal unlinked',
    );
  }

}
