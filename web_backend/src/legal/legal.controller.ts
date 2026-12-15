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
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { LegalPackService } from './legal-pack.service';
import { LegalService } from './legal.service';
import { hasPermission } from '../authentication/permission.decorator';
import {
  legalInstrumentsPermission,
  legalPacksPermission,
  legalRequirementsPermission,
  legalTopicsPermission,
} from '../permissions/permissions';
import { formatResponse } from '../util/helper-util';
import { PaginationDto } from '../common/pagination';
import {
  CreateLegalInstrumentDto,
  CreateLegalRequirementDto,
  CreateLegalTopicDto,
  LegalRequirementByRecordQueryDto,
  LegalRequirementListQueryDto,
  ReplaceLegalRequirementLinksDto,
  UpdateLegalInstrumentDto,
  UpdateLegalRequirementDto,
  UpdateLegalTopicDto,
  LoadOntarioPackDto,
  LegalPackStatusDto,
  PendingLegalRequirementsByInstrumentDto,
  RejectLegalRequirementDto,
} from './dtos';

@ApiTags('Legal register')
@ApiBearerAuth()
@Controller('legal')
export class LegalController {
  private readonly logger = new Logger(LegalController.name);

  constructor(
    private readonly legalService: LegalService,
    private readonly legalPackService: LegalPackService,
  ) {}

  @Post('instruments')
  @ApiOperation({ summary: 'Create a legal instrument' })
  @hasPermission({
    subject: legalInstrumentsPermission.subject,
    actions: ['create'],
  })
  async createInstrument(@Body() dto: CreateLegalInstrumentDto, @Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.legalService.createInstrument(dto, req.user),
      res,
      'Instrument created',
    );
  }

  @Get('instruments')
  @ApiOperation({ summary: 'List legal instruments' })
  @hasPermission({
    subject: legalInstrumentsPermission.subject,
    actions: ['read'],
  })
  async listInstruments(
    @Query() pagination: PaginationDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.legalService.listInstruments(req.user, pagination),
      res,
      'Instruments listed',
    );
  }

  @Get('instruments/:id')
  @ApiOperation({ summary: 'Get a legal instrument' })
  @hasPermission({
    subject: legalInstrumentsPermission.subject,
    actions: ['read'],
  })
  async getInstrument(@Param('id') id: string, @Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.legalService.getInstrument(id, req.user),
      res,
      'Instrument fetched',
    );
  }

  @Put('instruments/:id')
  @ApiOperation({ summary: 'Update a legal instrument' })
  @hasPermission({
    subject: legalInstrumentsPermission.subject,
    actions: ['update'],
  })
  async updateInstrument(
    @Param('id') id: string,
    @Body() dto: UpdateLegalInstrumentDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.legalService.updateInstrument(id, dto, req.user),
      res,
      'Instrument updated',
    );
  }

  @Delete('instruments/:id')
  @ApiOperation({ summary: 'Delete a legal instrument' })
  @hasPermission({
    subject: legalInstrumentsPermission.subject,
    actions: ['delete'],
  })
  async deleteInstrument(@Param('id') id: string, @Res() res) {
    return formatResponse(
      this.logger,
      this.legalService.deleteInstrument(id),
      res,
      'Instrument deleted',
    );
  }

  @Post('requirements')
  @ApiOperation({ summary: 'Create a legal requirement' })
  @hasPermission({
    subject: legalRequirementsPermission.subject,
    actions: ['create'],
  })
  async createRequirement(
    @Body() dto: CreateLegalRequirementDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.legalService.createRequirement(dto, req.user),
      res,
      'Requirement created',
    );
  }

  @Get('requirements')
  @ApiOperation({ summary: 'List legal requirements' })
  @hasPermission({
    subject: legalRequirementsPermission.subject,
    actions: ['read'],
  })
  async listRequirements(
    @Query() query: LegalRequirementListQueryDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.legalService.listRequirements(req.user, query),
      res,
      'Requirements listed',
    );
  }

  @Get('requirements/by-record')
  @ApiOperation({ summary: 'List requirements linked to a record' })
  @hasPermission({
    subject: legalRequirementsPermission.subject,
    actions: ['read'],
  })
  async requirementsByRecord(
    @Query() query: LegalRequirementByRecordQueryDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.legalService.requirementsByRecord(
        req.user,
        query.recordType,
        query.recordId,
      ),
      res,
      'Requirements by record',
    );
  }

  @Get('requirements/pending')
  @ApiOperation({ summary: 'List pending pack requirements grouped by instrument' })
  @hasPermission({
    subject: legalRequirementsPermission.subject,
    actions: ['read'],
  })
  async listPendingRequirements(@Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.legalService.listPendingRequirements(req.user),
      res,
      'Pending requirements listed',
    );
  }

  @Get('requirements/:id')
  @ApiOperation({ summary: 'Get a legal requirement' })
  @hasPermission({
    subject: legalRequirementsPermission.subject,
    actions: ['read'],
  })
  async getRequirement(@Param('id') id: string, @Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.legalService.getRequirement(id, req.user),
      res,
      'Requirement fetched',
    );
  }

  @Put('requirements/:id')
  @ApiOperation({ summary: 'Update a legal requirement' })
  @hasPermission({
    subject: legalRequirementsPermission.subject,
    actions: ['update'],
  })
  async updateRequirement(
    @Param('id') id: string,
    @Body() dto: UpdateLegalRequirementDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.legalService.updateRequirement(id, dto, req.user),
      res,
      'Requirement updated',
    );
  }

  @Delete('requirements/:id')
  @ApiOperation({ summary: 'Delete a legal requirement' })
  @hasPermission({
    subject: legalRequirementsPermission.subject,
    actions: ['delete'],
  })
  async deleteRequirement(@Param('id') id: string, @Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.legalService.deleteRequirement(id, req.user),
      res,
      'Requirement deleted',
    );
  }

  @Get('requirements/:id/links')
  @ApiOperation({ summary: 'Get resolved links for a requirement' })
  @hasPermission({
    subject: legalRequirementsPermission.subject,
    actions: ['read'],
  })
  async getRequirementLinks(@Param('id') id: string, @Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.legalService.getRequirementLinks(id, req.user),
      res,
      'Requirement links',
    );
  }

  @Put('requirements/:id/links')
  @ApiOperation({ summary: 'Replace links for a requirement' })
  @hasPermission({
    subject: legalRequirementsPermission.subject,
    actions: ['update'],
  })
  async replaceRequirementLinks(
    @Param('id') id: string,
    @Body() dto: ReplaceLegalRequirementLinksDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.legalService.replaceRequirementLinks(id, dto, req.user),
      res,
      'Requirement links updated',
    );
  }

  @Get('topics')
  @ApiOperation({ summary: 'List legal topics' })
  @hasPermission({
    subject: legalTopicsPermission.subject,
    actions: ['read'],
  })
  async listTopics(@Res() res) {
    return formatResponse(
      this.logger,
      this.legalService.listTopics(),
      res,
      'Topics listed',
    );
  }

  @Post('topics')
  @ApiOperation({ summary: 'Create a legal topic' })
  @hasPermission({
    subject: legalTopicsPermission.subject,
    actions: ['create'],
  })
  async createTopic(@Body() dto: CreateLegalTopicDto, @Res() res) {
    return formatResponse(
      this.logger,
      this.legalService.createTopic(dto),
      res,
      'Topic created',
    );
  }

  @Put('topics/:id')
  @ApiOperation({ summary: 'Update a legal topic' })
  @hasPermission({
    subject: legalTopicsPermission.subject,
    actions: ['update'],
  })
  async updateTopic(
    @Param('id') id: string,
    @Body() dto: UpdateLegalTopicDto,
    @Res() res,
  ) {
    return formatResponse(
      this.logger,
      this.legalService.updateTopic(id, dto),
      res,
      'Topic updated',
    );
  }

  @Delete('topics/:id')
  @ApiOperation({ summary: 'Delete a legal topic' })
  @hasPermission({
    subject: legalTopicsPermission.subject,
    actions: ['delete'],
  })
  async deleteTopic(@Param('id') id: string, @Res() res) {
    return formatResponse(
      this.logger,
      this.legalService.deleteTopic(id),
      res,
      'Topic deleted',
    );
  }

  @Get('link-types')
  @ApiOperation({ summary: 'List registered legal link record types' })
  @hasPermission({
    subject: legalRequirementsPermission.subject,
    actions: ['read'],
  })
  async linkTypes(@Res() res) {
    return formatResponse(
      this.logger,
      Promise.resolve(this.legalService.listLinkTypes()),
      res,
      'Link types',
    );
  }

  @Get('packs')
  @ApiOperation({ summary: 'List available legal starter packs and load status' })
  @hasPermission({
    subject: legalPacksPermission.subject,
    actions: ['read'],
  })
  async listPacks(@Res() res) {
    return formatResponse(
      this.logger,
      this.legalPackService.listPacks(),
      res,
      'Legal packs listed',
    );
  }

  @Post('packs/ontario/load')
  @ApiOperation({ summary: 'Load the Ontario starter pack for selected sectors' })
  @hasPermission({
    subject: legalPacksPermission.subject,
    actions: ['create'],
  })
  async loadOntarioPack(
    @Body() dto: LoadOntarioPackDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.legalPackService.loadOntarioPack(dto.sectors, req.user.id),
      res,
      'Ontario pack loaded',
    );
  }

  @Post('requirements/:id/accept')
  @ApiOperation({ summary: 'Accept a pending pack requirement into the register' })
  @hasPermission({
    subject: legalRequirementsPermission.subject,
    actions: ['accept'],
  })
  async acceptPackRequirement(
    @Param('id') id: string,
    @Body() dto: UpdateLegalRequirementDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.legalService.acceptPackRequirement(id, dto, req.user),
      res,
      'Requirement accepted',
    );
  }

  @Post('requirements/:id/reject')
  @ApiOperation({ summary: 'Reject a pending pack requirement with a reason' })
  @hasPermission({
    subject: legalRequirementsPermission.subject,
    actions: ['accept'],
  })
  async rejectPackRequirement(
    @Param('id') id: string,
    @Body() dto: RejectLegalRequirementDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.legalService.rejectPackRequirement(id, dto, req.user),
      res,
      'Requirement rejected',
    );
  }

  @Post('requirements/:id/return-to-pending')
  @ApiOperation({ summary: 'Return a rejected pack requirement to pending review' })
  @hasPermission({
    subject: legalRequirementsPermission.subject,
    actions: ['accept'],
  })
  async returnPackRequirementToPending(
    @Param('id') id: string,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.legalService.returnPackRequirementToPending(id, req.user),
      res,
      'Requirement returned to pending',
    );
  }
}