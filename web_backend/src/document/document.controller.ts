import {
  Body,
  Controller,
  Delete,
  Get,
  Logger,
  Param,
  Post,
  Put,
  Req,
  Res,
  Query,
  UseInterceptors,
  UseGuards,
  UploadedFiles,
  UploadedFile,
} from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiConflictResponse,
  ApiConsumes,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { formatResponse } from "../util/helper-util";
import { DocumentService } from "./document.service";
import {
  DocumentDto,
  DocumentTypeDto,
  DocumentFilterDto,
  CreateDocumentActionDto,
  CreateApprovalStrategyDto,
  CreateDocumentAcknowledgementDto,
  CreateDocumentDto,
  UpdateDocumentDto,
  CreateDocumentVersionDto,
  CreateChangeRequestDto,
  UpdateChangeRequestDto,
  ReviewChangeRequestDto,
  UploadVersionEditorContentDto,
  UploadVersionChecklistDto,
  AddDocumentContentContributorsDto,
  ChangeRequestFilterDto,
  CreateDocumentTemplateDto,
  DocumentTemplateFilterDto,
  CreateDocumentDraftDto,
  UpdateDocumentDraftDto,
  DocumentDraftFilterDto,
  AssistDocumentWriteDto,
  DocumentDraftDetailDto,
  ViewApprovalStrategyDto,
  ViewChangeRequestDto,
  ViewDocumentAcknowledgementDto,
} from "./dtos";
import { AgentRulesService } from "./agent-rules.service";
import { hasPermission } from "../authentication/permission.decorator";
import {
  DocumentTypePermission,
  approvalStrategyPermission,
  documentAcknowledgementPermission,
  PermissionEnum,
  DocumentPermission,
  changeRequestPermission,
  DocumentTemplatePermission,
} from "../permissions/permissions";
import { FileInterceptor, FilesInterceptor } from "@nestjs/platform-express";
import { uploadLimits } from '../common/upload-limits';
import { PaginationDto } from "../common/pagination";
import { HistoryInterceptor } from "../history/history.interceptor";
import { AiFeature } from "../ai/ai-feature.decorator";
import { AiFeatureGuard } from "../ai/ai-feature.guard";
import { AiCallLogInterceptor } from "../ai/ai-call-log.interceptor";
import { AiFeatureKey } from "../ai/ai-features";
import {
  CatalogErrorResponseDto,
  UnauthorizedResponseDto,
} from "../authentication/auth.dto";
import {
  AcknowledgementListItemResponseDto,
  AgentRulesResponseDto,
  ApprovalStrategyListItemResponseDto,
  ChangeRequestRecordResponseDto,
  CreateDocumentBodyDto,
  CreateDocumentDraftBodyDto,
  CreateDocumentTemplateBodyDto,
  CreateDocumentVersionBodyDto,
  DocumentActionResultResponseDto,
  DocumentDetailResponseDto,
  DocumentPersonResponseDto,
  DocumentTemplateDetailResponseDto,
  DocumentTemplateListResponseDto,
  DocumentTextResponseDto,
  DocumentTypeResponseDto,
  DocumentVersionCreatedResponseDto,
  NumericIdResponseDto,
  PaginatedChangeRequestListResponseDto,
  PaginatedDocumentListResponseDto,
  PaginatedDocumentVersionListResponseDto,
  PaginatedDraftListResponseDto,
  ReviewCommentsBodyDto,
  StringIdResponseDto,
  UpdateDocumentDraftBodyDto,
  UpdateDocumentTemplateBodyDto,
  UploadVersionEditorContentBodyDto,
  UploadVersionFileBodyDto,
  VersionChecklistSavedResponseDto,
  VersionContentResponseDto,
  VersionEditorSavedResponseDto,
  VersionFileUploadedResponseDto,
} from "./document.responses";
@ApiTags("Documents")
@ApiBearerAuth()
@Controller("documents")
export class DocumentController {
  constructor(
    private readonly documentService: DocumentService,
    private readonly agentRulesService: AgentRulesService,
  ) {}
  private readonly logger = new Logger(DocumentController.name);

  // Approval Strategy Endpoints

  @Get("approval-strategies")
  @ApiOperation({ summary: "List document approval strategies." })
  @ApiQuery({
    name: "search",
    required: false,
    type: String,
    description: "Matches the strategy name.",
  })
  @ApiOkResponse({ type: ApprovalStrategyListItemResponseDto, isArray: true })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: approvalStrategyPermission.subject,
    actions: [PermissionEnum.READ],
  })
  async getApprovalStrategies(
    @Query("search") search: string,
    @Req() req,
    @Res() res,
  ) {
    return formatResponse(
      this.logger,
      this.documentService.getApprovalStrategies(req.user, search),
      res,
      "Approval strategies fetched successfully",
    );
  }

  @Get("approval-strategies/:id")
  @ApiOperation({ summary: "Get one approval strategy." })
  @ApiOkResponse({ type: ViewApprovalStrategyDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: approvalStrategyPermission.subject,
    actions: [PermissionEnum.READ],
  })
  async getApprovalStrategyById(
    @Param("id") id: string,
    @Req() req,
    @Res() res,
  ) {
    return formatResponse(
      this.logger,
      this.documentService.getApprovalStrategyById(Number(id), req.user),
      res,
      "Approval strategy fetched successfully",
    );
  }

  @Put("approval-strategies/:id")
  @ApiOperation({ summary: "Update an approval strategy." })
  @ApiBody({ type: CreateApprovalStrategyDto })
  @ApiOkResponse({ type: NumericIdResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: approvalStrategyPermission.subject,
    actions: [PermissionEnum.UPDATE],
  })
  async updateApprovalStrategy(
    @Param("id") id: string,
    @Res() res,
    @Body() dto: CreateApprovalStrategyDto,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.documentService.updateApprovalStrategy(Number(id), dto, req.user),
      res,
      "Approval strategy updated successfully",
    );
  }

  @Delete("approval-strategies/:id")
  @ApiOperation({ summary: "Delete an approval strategy." })
  @ApiOkResponse({ type: NumericIdResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: approvalStrategyPermission.subject,
    actions: [PermissionEnum.DELETE],
  })
  async deleteApprovalStrategy(@Param("id") id: string, @Res() res) {
    return formatResponse(
      this.logger,
      this.documentService.deleteApprovalStrategy(Number(id)),
      res,
      "Approval strategy deleted successfully",
    );
  }

  @Post("approval-strategies")
  @ApiOperation({ summary: "Create an approval strategy." })
  @ApiBody({ type: CreateApprovalStrategyDto })
  @ApiOkResponse({ type: NumericIdResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: approvalStrategyPermission.subject,
    actions: [PermissionEnum.CREATE],
  })
  async createApprovalStrategy(
    @Res() res,
    @Body() dto: CreateApprovalStrategyDto,
  ) {
    return formatResponse(
      this.logger,
      this.documentService.createApprovalStrategy(dto),
      res,
      "Approval strategy created successfully",
    );
  }

  // Document Acknowledgement Endpoints

  @Get("document-acknowledgements")
  @ApiOperation({ summary: "List document acknowledgement campaigns." })
  @ApiQuery({
    name: "search",
    required: false,
    type: String,
    description: "Matches the campaign name.",
  })
  @ApiOkResponse({ type: AcknowledgementListItemResponseDto, isArray: true })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: documentAcknowledgementPermission.subject,
    actions: [PermissionEnum.READ],
  })
  async getDocumentAcknowledgements(
    @Query("search") search: string,
    @Req() req,
    @Res() res,
  ) {
    return formatResponse(
      this.logger,
      this.documentService.getDocumentAcknowledgements(req.user, search),
      res,
      "Document acknowledgements fetched successfully",
    );
  }

  @Get("document-acknowledgements/:id")
  @ApiOperation({ summary: "Get one document acknowledgement campaign." })
  @ApiOkResponse({ type: ViewDocumentAcknowledgementDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: documentAcknowledgementPermission.subject,
    actions: [PermissionEnum.READ],
  })
  async getDocumentAcknowledgementById(
    @Param("id") id: string,
    @Req() req,
    @Res() res,
  ) {
    return formatResponse(
      this.logger,
      this.documentService.getDocumentAcknowledgementById(Number(id), req.user),
      res,
      "Document acknowledgement fetched successfully",
    );
  }

  @Put("document-acknowledgements/:id")
  @ApiOperation({ summary: "Update a document acknowledgement campaign." })
  @ApiBody({ type: CreateDocumentAcknowledgementDto })
  @ApiOkResponse({ type: NumericIdResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: documentAcknowledgementPermission.subject,
    actions: [PermissionEnum.UPDATE],
  })
  async updateDocumentAcknowledgement(
    @Param("id") id: string,
    @Res() res,
    @Body() dto: CreateDocumentAcknowledgementDto,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.documentService.updateDocumentAcknowledgement(
        Number(id),
        dto,
        req.user,
      ),
      res,
      "Document acknowledgement updated successfully",
    );
  }

  @Delete("document-acknowledgements/:id")
  @ApiOperation({ summary: "Delete a document acknowledgement campaign." })
  @ApiOkResponse({ type: NumericIdResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: documentAcknowledgementPermission.subject,
    actions: [PermissionEnum.DELETE],
  })
  async deleteDocumentAcknowledgement(@Param("id") id: string, @Res() res) {
    return formatResponse(
      this.logger,
      this.documentService.deleteDocumentAcknowledgement(Number(id)),
      res,
      "Document acknowledgement deleted successfully",
    );
  }

  @Post("document-acknowledgements")
  @ApiOperation({ summary: "Create a document acknowledgement campaign." })
  @ApiBody({ type: CreateDocumentAcknowledgementDto })
  @ApiOkResponse({ type: NumericIdResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: documentAcknowledgementPermission.subject,
    actions: [PermissionEnum.CREATE],
  })
  async createDocumentAcknowledgement(
    @Res() res,
    @Body() dto: CreateDocumentAcknowledgementDto,
  ) {
    return formatResponse(
      this.logger,
      this.documentService.createDocumentAcknowledgement(dto),
      res,
      "Document acknowledgement created successfully",
    );
  }

  @Post()
  @ApiOperation({ summary: "Create a document." })
  @ApiConsumes("multipart/form-data")
  @ApiBody({ type: CreateDocumentBodyDto })
  @ApiOkResponse({ type: DocumentVersionCreatedResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @ApiConflictResponse({ type: CatalogErrorResponseDto })
  @hasPermission({ subject: DocumentPermission.subject, actions: ["create"] })
  @UseInterceptors(FilesInterceptor("file", { limits: uploadLimits() }))
  async create(
    @Req() req,
    @Res() res,
    @Body() dto: CreateDocumentDto,
    @UploadedFiles() file: Array<any>,
  ) {
    return formatResponse(
      this.logger,
      this.documentService.createDocument(dto, req.user, file?.[0]),
      res,
      "Document created successfully",
    );
  }

  @Get("drafts")
  @ApiOperation({ summary: "List document drafts." })
  @ApiOkResponse({ type: PaginatedDraftListResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @hasPermission({ subject: DocumentPermission.subject, actions: ["read"] })
  async getDrafts(
    @Req() req,
    @Res() res,
    @Query() paginationDto: PaginationDto,
    @Query() filterDto: DocumentDraftFilterDto,
  ) {
    return formatResponse(
      this.logger,
      this.documentService.getDocumentDrafts(
        req.user,
        paginationDto,
        filterDto,
      ),
      res,
      "Document drafts fetched successfully",
    );
  }

  @Get("drafts/:id")
  @ApiOperation({ summary: "Get one document draft." })
  @ApiOkResponse({ type: DocumentDraftDetailDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({ subject: DocumentPermission.subject, actions: ["read"] })
  async getDraftById(@Param("id") id: string, @Req() req, @Res() res) {
    return formatResponse(
      this.logger,
      this.documentService.getDocumentDraftById(id, req.user),
      res,
      "Document draft fetched successfully",
    );
  }

  @Post("drafts")
  @ApiOperation({ summary: "Create a document draft." })
  @ApiConsumes("multipart/form-data")
  @ApiBody({ type: CreateDocumentDraftBodyDto })
  @ApiOkResponse({ type: StringIdResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({ subject: DocumentPermission.subject, actions: ["create"] })
  @UseInterceptors(FileInterceptor("file", { limits: uploadLimits() }))
  async createDraft(
    @Req() req,
    @Res() res,
    @Body() dto: CreateDocumentDraftDto,
    @UploadedFile() file?: any,
  ) {
    return formatResponse(
      this.logger,
      this.documentService.saveDocumentDraft(undefined, dto, req.user, file),
      res,
      "Document draft created successfully",
    );
  }

  @Put("drafts/:id")
  @ApiOperation({ summary: "Update a document draft." })
  @ApiConsumes("multipart/form-data")
  @ApiBody({ type: UpdateDocumentDraftBodyDto })
  @ApiOkResponse({ type: StringIdResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({ subject: DocumentPermission.subject, actions: ["update"] })
  @UseInterceptors(FileInterceptor("file", { limits: uploadLimits() }))
  async updateDraft(
    @Param("id") id: string,
    @Req() req,
    @Res() res,
    @Body() dto: UpdateDocumentDraftDto,
    @UploadedFile() file?: any,
  ) {
    return formatResponse(
      this.logger,
      this.documentService.saveDocumentDraft(id, dto, req.user, file),
      res,
      "Document draft updated successfully",
    );
  }

  @Delete("drafts/:id")
  @ApiOperation({ summary: "Delete a document draft." })
  @ApiOkResponse({ type: StringIdResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({ subject: DocumentPermission.subject, actions: ["delete"] })
  async deleteDraft(@Param("id") id: string, @Req() req, @Res() res) {
    return formatResponse(
      this.logger,
      this.documentService.deleteDocumentDraft(id, req.user),
      res,
      "Document draft deleted successfully",
    );
  }

  @Get()
  @ApiOperation({ summary: "List documents, with filters." })
  @ApiOkResponse({ type: PaginatedDocumentListResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @hasPermission({ subject: DocumentPermission.subject, actions: ["read"] })
  async getAll(
    @Req() req,
    @Res() res,
    @Query() paginationDto: PaginationDto,
    @Query() filterDto: DocumentFilterDto,
  ) {
    return formatResponse(
      this.logger,
      this.documentService.getDocuments(req.user, paginationDto, filterDto),
      res,
      "Documents fetched successfully",
    );
  }

  @Get("types")
  @ApiOperation({ summary: "List document types." })
  @ApiQuery({
    name: "search",
    required: false,
    type: String,
    description: "Matches the category name or code.",
  })
  @ApiOkResponse({ type: DocumentTypeResponseDto, isArray: true })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: DocumentTypePermission.subject,
    actions: ["read"],
  })
  async getDocumentTypes(
    @Res() res: Response,
    @Query("search") search?: string,
  ) {
    return formatResponse(
      this.logger,
      this.documentService.getDocumentTypes(search),
      res,
      "Document types fetched successfully",
    );
  }

  @Get("versions/all")
  @ApiOperation({ summary: "List document versions across documents." })
  @ApiOkResponse({ type: PaginatedDocumentVersionListResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @hasPermission({ subject: DocumentPermission.subject, actions: ["read"] })
  async getDocumentVersions(
    @Res() res,
    @Query() paginationDto: PaginationDto,
    @Query() filterDto: DocumentFilterDto,
  ) {
    return formatResponse(
      this.logger,
      this.documentService.getDocumentVersions(paginationDto, filterDto),
      res,
      "Document versions fetched successfully",
    );
  }
  @Post("change-requests")
  @ApiOperation({ summary: "Create a document change request." })
  @ApiBody({ type: CreateChangeRequestDto })
  @ApiOkResponse({ type: NumericIdResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: changeRequestPermission.subject,
    actions: ["create"],
  })
  async createChangeRequest(
    @Res() res,
    @Body() dto: CreateChangeRequestDto,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.documentService.createChangeRequest(dto, req.user),
      res,
      "Change request created successfully",
    );
  }

  @Get("change-requests")
  @ApiOperation({ summary: "List document change requests." })
  @ApiOkResponse({ type: PaginatedChangeRequestListResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: changeRequestPermission.subject,
    actions: ["read"],
  })
  async getChangeRequests(
    @Req() req,
    @Res() res,
    @Query() paginationDto: PaginationDto,
    @Query() filterDto: ChangeRequestFilterDto,
  ) {
    return formatResponse(
      this.logger,
      this.documentService.getChangeRequests(
        req.user,
        paginationDto,
        filterDto,
      ),
      res,
      "Change requests fetched successfully",
    );
  }

  @Get("change-requests/:id")
  @ApiOperation({ summary: "Get one change request." })
  @ApiOkResponse({ type: ViewChangeRequestDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: changeRequestPermission.subject,
    actions: ["read"],
  })
  async getChangeRequestById(@Param("id") id: string, @Req() req, @Res() res) {
    return formatResponse(
      this.logger,
      this.documentService.getChangeRequestById(Number(id), req.user),
      res,
      "Change request fetched successfully",
    );
  }

  @Put("change-requests/:id")
  @ApiOperation({ summary: "Update a change request." })
  @ApiBody({ type: UpdateChangeRequestDto })
  @ApiOkResponse({ type: ChangeRequestRecordResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: changeRequestPermission.subject,
    actions: ["update"],
  })
  async updateChangeRequest(
    @Param("id") id: string,
    @Res() res,
    @Body() dto: UpdateChangeRequestDto,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.documentService.updateChangeRequest(Number(id), dto, req.user),
      res,
      "Change request updated successfully",
    );
  }

  @Post("change-requests/:id/review")
  @ApiOperation({ summary: "Approve or reject a change request." })
  @ApiBody({ type: ReviewChangeRequestDto })
  @ApiOkResponse({ type: ChangeRequestRecordResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: changeRequestPermission.subject,
    actions: ["update"],
  })
  async reviewChangeRequest(
    @Param("id") id: string,
    @Res() res,
    @Body() dto: ReviewChangeRequestDto,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.documentService.reviewChangeRequest(Number(id), dto, req.user),
      res,
      "Change request reviewed successfully",
    );
  }

  @Delete("change-requests/:id")
  @ApiOperation({ summary: "Delete a change request." })
  @ApiOkResponse({
    description: "Change request deleted. Response body is empty.",
  })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: changeRequestPermission.subject,
    actions: ["delete"],
  })
  async deleteChangeRequest(@Param("id") id: string, @Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.documentService.deleteChangeRequest(Number(id), req.user),
      res,
      "Change request deleted successfully",
    );
  }

  @Post("types")
  @ApiOperation({ summary: "Create a document type." })
  @ApiBody({ type: DocumentTypeDto })
  @ApiOkResponse({ type: NumericIdResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiConflictResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: DocumentTypePermission.subject,
    actions: ["create"],
  })
  async createDocumentType(
    @Res() res: Response,
    @Req() req,
    @Body() documentTypeDto: DocumentTypeDto,
  ) {
    return formatResponse(
      this.logger,
      this.documentService.createDocumentType(documentTypeDto, req.user),
      res,
      "Document type created successfully",
    );
  }

  // Document Template Endpoints
  @Get("templates")
  @ApiOperation({ summary: "List document templates." })
  @ApiOkResponse({ type: DocumentTemplateListResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: DocumentTemplatePermission.subject,
    actions: ["read"],
  })
  async getDocumentTemplates(
    @Res() res: Response,
    @Query() paginationDto: PaginationDto,
    @Query() filterDto: DocumentTemplateFilterDto,
  ) {
    return formatResponse(
      this.logger,
      this.documentService.getDocumentTemplates(
        paginationDto ?? { page: 1, perPage: 10 },
        filterDto,
      ),
      res,
      "Document templates fetched successfully",
    );
  }

  @Get("templates/:id")
  @ApiOperation({ summary: "Get one document template." })
  @ApiOkResponse({ type: DocumentTemplateDetailResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: DocumentTemplatePermission.subject,
    actions: ["read"],
  })
  async getDocumentTemplateById(@Param("id") id: string, @Res() res) {
    return formatResponse(
      this.logger,
      this.documentService.getDocumentTemplateById(id),
      res,
      "Document template fetched successfully",
    );
  }

  @Post("templates")
  @ApiOperation({ summary: "Create a document template." })
  @ApiConsumes("multipart/form-data")
  @ApiBody({ type: CreateDocumentTemplateBodyDto })
  @ApiOkResponse({ type: StringIdResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiConflictResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: DocumentTemplatePermission.subject,
    actions: [PermissionEnum.CREATE],
  })
  @UseInterceptors(FileInterceptor("file", { limits: uploadLimits() }))
  async createDocumentTemplate(
    @Req() req,
    @Res() res,
    @Body() dto: CreateDocumentTemplateDto,
    @UploadedFile() file?: any,
  ) {
    return formatResponse(
      this.logger,
      this.documentService.createDocumentTemplate(dto, req.user, file),
      res,
      "Document template created successfully",
    );
  }

  @Put("templates/:id")
  @ApiOperation({ summary: "Update a document template." })
  @ApiConsumes("multipart/form-data")
  @ApiBody({ type: UpdateDocumentTemplateBodyDto })
  @ApiOkResponse({ type: StringIdResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: DocumentTemplatePermission.subject,
    actions: [PermissionEnum.UPDATE],
  })
  @UseInterceptors(FileInterceptor("file", { limits: uploadLimits() }))
  async updateDocumentTemplate(
    @Param("id") id: string,
    @Req() req,
    @Res() res,
    @Body() dto: CreateDocumentTemplateDto,
    @UploadedFile() file?: any,
  ) {
    return formatResponse(
      this.logger,
      this.documentService.updateDocumentTemplate(id, dto, req.user, file),
      res,
      "Document template updated successfully",
    );
  }

  @Delete("templates/:id")
  @ApiOperation({ summary: "Delete a document template." })
  @ApiOkResponse({ type: StringIdResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: DocumentTemplatePermission.subject,
    actions: ["delete"],
  })
  async deleteDocumentTemplate(@Param("id") id: string, @Res() res) {
    return formatResponse(
      this.logger,
      this.documentService.deleteDocumentTemplate(id),
      res,
      "Document template deleted successfully",
    );
  }

  @Put(":id")
  @ApiOperation({ summary: "Update a document." })
  @ApiBody({ type: UpdateDocumentDto })
  @ApiOkResponse({ type: DocumentVersionCreatedResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @ApiConflictResponse({ type: CatalogErrorResponseDto })
  @hasPermission({ subject: DocumentPermission.subject, actions: ["update"] })
  async update(
    @Param("id") id: string,
    @Res() res,
    @Req() req,
    @Body() dto: UpdateDocumentDto,
  ) {
    return formatResponse(
      this.logger,
      this.documentService.updateDocument(id, dto, req.user),
      res,
      "Document updated successfully",
    );
  }

  @Delete(":id")
  @ApiOperation({ summary: "Delete a document." })
  @ApiOkResponse({ type: StringIdResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({ subject: DocumentPermission.subject, actions: ["delete"] })
  async delete(@Param("id") id: string, @Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.documentService.deleteDocument(id, req.user),
      res,
      "Document deleted successfully",
    );
  }

  @Get("types/:id")
  @ApiOperation({ summary: "Get one document type." })
  @ApiOkResponse({ type: DocumentTypeResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: DocumentTypePermission.subject,
    actions: ["read"],
  })
  async getDocumentTypeById(@Res() res: Response, @Param("id") id: string) {
    return formatResponse(
      this.logger,
      this.documentService.getDocumentTypeById(parseInt(id)),
      res,
      "Document type fetched successfully",
    );
  }

  @Put("types/:id")
  @ApiOperation({ summary: "Update a document type." })
  @ApiBody({ type: DocumentTypeDto })
  @ApiOkResponse({ type: NumericIdResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @ApiConflictResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: DocumentTypePermission.subject,
    actions: ["update"],
  })
  async updateDocumentType(
    @Res() res: Response,
    @Param("id") id: string,
    @Body() documentTypeDto: DocumentTypeDto,
  ) {
    return formatResponse(
      this.logger,
      this.documentService.updateDocumentType(parseInt(id), documentTypeDto),
      res,
      "Document type updated successfully",
    );
  }

  @Delete("types/:id")
  @ApiOperation({ summary: "Delete a document type." })
  @ApiOkResponse({ type: NumericIdResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: DocumentTypePermission.subject,
    actions: ["delete"],
  })
  async deleteDocumentType(@Res() res: Response, @Param("id") id: string) {
    return formatResponse(
      this.logger,
      this.documentService.deleteDocumentType(parseInt(id)),
      res,
      "Document type deleted successfully",
    );
  }

  @Post(":id/actions")
  @ApiOperation({
    summary: "Record an approval or review action on a document.",
  })
  @ApiBody({ type: CreateDocumentActionDto })
  @ApiOkResponse({ type: NumericIdResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: DocumentPermission.subject,
    actions: ["read"],
  })
  async createDocumentAction(
    @Res() res: Response,
    @Req() req,
    @Body() createDocumentActionDto: CreateDocumentActionDto,
  ) {
    return formatResponse(
      this.logger,
      this.documentService.createDocumentAction(
        createDocumentActionDto,
        req.params.id,
        req.user,
      ),
      res,
      "Document action created successfully",
    );
  }

  @Put(":id/override-approve")
  @ApiOperation({
    summary: "Approve a document without the normal approval path.",
  })
  @ApiOkResponse({ type: DocumentActionResultResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: DocumentPermission.subject,
    actions: ["override_approve"],
  })
  async overrideApprove(@Param("id") id: string, @Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.documentService.overrideApprove(id, req.user),
      res,
      "Document approved successfully",
    );
  }

  @Put(":id/mark-obsolete")
  @ApiOperation({ summary: "Mark a document obsolete." })
  @ApiOkResponse({ type: DocumentActionResultResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: DocumentPermission.subject,
    actions: ["update"],
  })
  async markObsolete(@Param("id") id: string, @Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.documentService.markObsolete(id, req.user),
      res,
      "Document marked as obsolete successfully",
    );
  }

  @Delete(":id/actions/:actionId")
  @ApiOperation({ summary: "Delete a document action." })
  @ApiOkResponse({ type: DocumentActionResultResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  async deleteDocumentAction(
    @Param("id") documentId: string,
    @Param("actionId") actionId: string,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.documentService.deleteDocumentAction(documentId, actionId, req.user),
      res,
      "Comment deleted successfully",
    );
  }

  @Get("agent/rules")
  @ApiOperation({ summary: "Get the rules file the agent follows." })
  @ApiOkResponse({ type: AgentRulesResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @hasPermission({ subject: DocumentPermission.subject, actions: ["read"] })
  async getAgentRules(@Res() res) {
    return formatResponse(
      this.logger,
      this.agentRulesService.getRules(),
      res,
      "Agent rules fetched successfully",
    );
  }

  @Get(":id/text")
  @ApiOperation({
    summary: "Get the extracted text of a document when extraction is ready.",
  })
  @ApiOkResponse({ type: DocumentTextResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @AiFeature(AiFeatureKey.DOCUMENT_TEXT)
  @UseGuards(AiFeatureGuard)
  @UseInterceptors(AiCallLogInterceptor)
  @hasPermission({ subject: DocumentPermission.subject, actions: ["read_text"] })
  async getDocumentText(@Param("id") id: string, @Req() req, @Res() res) {
    return formatResponse(
      this.logger,
      this.documentService.getDocumentText(id, req.user),
      res,
      "Document text fetched successfully",
    );
  }

  @Get(":id")
  @ApiOperation({ summary: "Get one document." })
  @ApiQuery({
    name: "includeLatestPublishedContent",
    required: false,
    type: String,
    description:
      "Pass true or 1 to include the latest published editor content.",
  })
  @ApiOkResponse({ type: DocumentDetailResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({ subject: DocumentPermission.subject, actions: ["read"] })
  async getDocumentById(
    @Param("id") id: string,
    @Query("includeLatestPublishedContent")
    includeLatestPublishedContent: string,
    @Req() req,
    @Res() res,
  ) {
    const options =
      includeLatestPublishedContent === "true" ||
      includeLatestPublishedContent === "1"
        ? { includeLatestPublishedContent: true }
        : undefined;
    return formatResponse(
      this.logger,
      this.documentService.viewDocument(id, req.user, options),
      res,
      "Document fetched successfully",
    );
  }

  @Post(":id/content-contributors")
  @ApiOperation({
    summary: "Add people who can edit this document and create new versions.",
  })
  @ApiBody({ type: AddDocumentContentContributorsDto })
  @ApiOkResponse({ type: DocumentPersonResponseDto, isArray: true })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({ subject: DocumentPermission.subject, actions: ["update"] })
  async addContentContributors(
    @Param("id") id: string,
    @Body() dto: AddDocumentContentContributorsDto,
    @Req() req,
    @Res() res,
  ) {
    return formatResponse(
      this.logger,
      this.documentService.addContentContributors(id, dto.userIds, req.user),
      res,
      "Document contributors added successfully",
    );
  }

  @Delete(":id/content-contributors/:userId")
  @ApiOperation({
    summary: "Remove a person who can edit this document.",
  })
  @ApiOkResponse({ type: DocumentPersonResponseDto, isArray: true })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({ subject: DocumentPermission.subject, actions: ["update"] })
  async removeContentContributor(
    @Param("id") id: string,
    @Param("userId") userId: string,
    @Req() req,
    @Res() res,
  ) {
    return formatResponse(
      this.logger,
      this.documentService.removeContentContributor(id, userId, req.user),
      res,
      "Document contributor removed successfully",
    );
  }

  @Post(":id/versions")
  @ApiOperation({ summary: "Create a new version of a document." })
  @ApiConsumes("multipart/form-data")
  @ApiBody({ type: CreateDocumentVersionBodyDto })
  @ApiOkResponse({ type: DocumentVersionCreatedResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({ subject: DocumentPermission.subject, actions: ["update"] })
  @UseInterceptors(FileInterceptor("file", { limits: uploadLimits() }))
  async createNewVersion(
    @Param("id") id: string,
    @Res() res,
    @Req() req,
    @Body() dto: CreateDocumentVersionDto,
    @UploadedFile() file?: any,
  ) {
    return formatResponse(
      this.logger,
      this.documentService.createNewVersion(id, dto, req.user, file),
      res,
      "Document version created successfully",
    );
  }

  @Get(":id/versions/:versionId/content")
  @ApiOperation({
    summary: "Get the file or editor content of a document version.",
  })
  @ApiQuery({
    name: "preserveMaskedText",
    required: false,
    type: String,
    description:
      "Pass true or 1 to keep masked text when the caller can edit the document.",
  })
  @ApiOkResponse({ type: VersionContentResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({ subject: DocumentPermission.subject, actions: ["read"] })
  async getVersionContent(
    @Param("id") id: string,
    @Param("versionId") versionId: string,
    @Query("preserveMaskedText") preserveMaskedText: string,
    @Req() req,
    @Res() res,
  ) {
    return formatResponse(
      this.logger,
      this.documentService.getVersionContent(id, Number(versionId), req.user, {
        preserveMaskedText:
          preserveMaskedText === "true" || preserveMaskedText === "1",
      }),
      res,
      "Version content fetched successfully",
    );
  }

  @Post(":id/versions/:versionId/upload-file")
  @ApiOperation({ summary: "Upload a file for a document version." })
  @ApiConsumes("multipart/form-data")
  @ApiBody({ type: UploadVersionFileBodyDto })
  @ApiOkResponse({ type: VersionFileUploadedResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({ subject: DocumentPermission.subject, actions: ["update"] })
  @UseInterceptors(FilesInterceptor("file", { limits: uploadLimits() }))
  async uploadVersionFile(
    @Param("id") id: string,
    @Param("versionId") versionId: string,
    @Req() req,
    @Res() res,
    @Body() dto: CreateDocumentVersionDto,
    @UploadedFiles() files?: Array<any>,
  ) {
    return formatResponse(
      this.logger,
      this.documentService.uploadVersionFile(
        id,
        Number(versionId),
        req.user,
        files?.[0],
        dto.changes,
      ),
      res,
      "File uploaded successfully",
    );
  }

  @Put(":id/versions/:versionId/review-comments")
  @ApiOperation({ summary: "Save review comments on a document version." })
  @ApiConsumes("multipart/form-data")
  @ApiBody({ type: ReviewCommentsBodyDto })
  @ApiOkResponse({ type: VersionEditorSavedResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({ subject: DocumentPermission.subject, actions: ["read"] })
  @UseInterceptors(FileInterceptor("file", { limits: uploadLimits() }))
  async saveVersionReviewComments(
    @Param("id") id: string,
    @Param("versionId") versionId: string,
    @Req() req,
    @Res() res,
    @UploadedFile() file?: any,
  ) {
    return formatResponse(
      this.logger,
      this.documentService.saveVersionReviewComments(
        id,
        Number(versionId),
        req.user,
        file,
      ),
      res,
      "Review comments saved for this version",
    );
  }

  @Put(":id/versions/:versionId/editor-content")
  @ApiOperation({ summary: "Save editor content for a document version." })
  @ApiConsumes("multipart/form-data")
  @ApiBody({ type: UploadVersionEditorContentBodyDto })
  @ApiOkResponse({ type: VersionEditorSavedResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({ subject: DocumentPermission.subject, actions: ["update"] })
  @UseInterceptors(FileInterceptor("file", { limits: uploadLimits() }))
  async uploadVersionEditorContent(
    @Param("id") id: string,
    @Param("versionId") versionId: string,
    @Req() req,
    @Res() res,
    @Body() dto: UploadVersionEditorContentDto,
    @UploadedFile() file?: any,
  ) {
    return formatResponse(
      this.logger,
      this.documentService.uploadVersionEditorContent(
        id,
        Number(versionId),
        dto,
        req.user,
        file,
      ),
      res,
      "Editor content saved for this version",
    );
  }

  @Put(":id/versions/:versionId/checklist")
  @ApiOperation({ summary: "Save the checklist for a document version." })
  @ApiBody({ type: UploadVersionChecklistDto })
  @ApiOkResponse({ type: VersionChecklistSavedResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({ subject: DocumentPermission.subject, actions: ["update"] })
  async uploadVersionChecklist(
    @Param("id") id: string,
    @Param("versionId") versionId: string,
    @Req() req,
    @Res() res,
    @Body() dto: UploadVersionChecklistDto,
  ) {
    return formatResponse(
      this.logger,
      this.documentService.uploadVersionChecklist(
        id,
        Number(versionId),
        dto,
        req.user,
      ),
      res,
      "Checklist saved for this version",
    );
  }

  // Change Request Endpoints
}
