import { Body, Controller, Get, Logger, Param, Post, Query, Req, Res } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { hasPermission } from '../authentication/permission.decorator';
import {
  CatalogErrorResponseDto,
  UnauthorizedResponseDto,
} from '../authentication/auth.dto';
import { DocumentPermission, PermissionEnum } from '../permissions/permissions';
import { formatResponse } from '../util/helper-util';
import {
  CreateDocumentReviewBodyDto,
  DocumentReviewListResponseDto,
  DocumentReviewRecordResponseDto,
  OhsaPoliciesResponseDto,
  ReviewReportQueryDto,
  ReviewReportResponseDto,
} from './document-review.responses';
import { DocumentReviewService } from './document-review.service';

@ApiTags('Documents')
@ApiBearerAuth()
@Controller('documents')
export class DocumentReviewController {
  private readonly logger = new Logger(DocumentReviewController.name);

  constructor(private readonly documentReviewService: DocumentReviewService) {}

  @Get('review-report')
  @ApiOperation({ summary: 'List documents due for periodic review by bucket.' })
  @ApiQuery({ name: 'siteId', required: false })
  @ApiQuery({ name: 'ownerId', required: false })
  @ApiQuery({ name: 'teamId', required: false, type: Number })
  @ApiQuery({ name: 'ohsaOnly', required: false, type: Boolean })
  @ApiOkResponse({ type: ReviewReportResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({
    subject: DocumentPermission.subject,
    actions: [PermissionEnum.READ],
  })
  async reviewReport(@Query() query: ReviewReportQueryDto, @Req() req, @Res() res) {
    return formatResponse(
      this.logger,
      this.documentReviewService.getReviewReport(req.user, query),
      res,
      'Document review report',
    );
  }

  @Get('ohsa-policies')
  @ApiOperation({ summary: 'Review status of the three OHSA-required policies.' })
  @ApiOkResponse({ type: OhsaPoliciesResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({
    subject: DocumentPermission.subject,
    actions: [PermissionEnum.READ],
  })
  async ohsaPolicies(@Res() res) {
    return formatResponse(
      this.logger,
      this.documentReviewService.ohsaPolicyStatus(),
      res,
      'OHSA policies',
    );
  }

  @Post(':id/reviews')
  @ApiOperation({ summary: 'Record a periodic document review.' })
  @ApiOkResponse({ type: DocumentReviewRecordResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiForbiddenResponse({ type: CatalogErrorResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: DocumentPermission.subject,
    actions: ['review'],
  })
  async createReview(
    @Param('id') id: string,
    @Body() body: CreateDocumentReviewBodyDto,
    @Req() req,
    @Res() res,
  ) {
    return formatResponse(
      this.logger,
      this.documentReviewService.createReview(id, body, req.user),
      res,
      'Review recorded',
    );
  }

  @Get(':id/reviews')
  @ApiOperation({ summary: 'List periodic reviews for a document.' })
  @ApiOkResponse({ type: DocumentReviewListResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: DocumentPermission.subject,
    actions: [PermissionEnum.READ],
  })
  async listReviews(@Param('id') id: string, @Req() req, @Res() res) {
    return formatResponse(
      this.logger,
      this.documentReviewService.listReviews(id, req.user),
      res,
      'Document reviews',
    );
  }
}