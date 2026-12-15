import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Logger,
  Param,
  Post,
  Put,
  Req,
  Res,
} from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import type { Response } from "express";
import { EntityManager } from "typeorm";
import { InjectEntityManager } from "@nestjs/typeorm";
import { hasPermission } from "../authentication/permission.decorator";
import {
  CatalogErrorResponseDto,
  UnauthorizedResponseDto,
} from "../authentication/auth.dto";
import {
  PermissionEnum,
  standardLibraryPermission,
  standardsPermission,
} from "../permissions/permissions";
import { formatResponse } from "../util/helper-util";
import { ClauseTreeImporter } from "./clause-tree-importer";
import { MAX_IMPORT_BYTES } from "./clause-tree.schema";
import { ClauseService } from "./clause.service";
import {
  ClauseIdParamDto,
  ImportStandardDto,
  ImportStandardResultDto,
  LibraryStandardResponseDto,
  SetClauseApplicabilityDto,
  SetClauseLicensedTextDto,
  StandardVersionIdParamDto,
} from "./dtos";
import { standardsLibraryHttpError } from "./standards.errors";

@ApiTags("Standards")
@ApiBearerAuth()
@Controller("standards")
export class LibraryController {
  private readonly logger = new Logger(LibraryController.name);

  constructor(
    private readonly clauseService: ClauseService,
    @InjectEntityManager()
    private readonly entityManager: EntityManager,
  ) {}

  @Get("library")
  @ApiOperation({ summary: "List standards and versions in the library." })
  @ApiOkResponse({ type: LibraryStandardResponseDto, isArray: true })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({
    subject: standardsPermission.subject,
    actions: [PermissionEnum.READ],
  })
  async listLibrary(@Res() res: Response) {
    return formatResponse(
      this.logger,
      this.clauseService.listLibrary(),
      res,
      "Standards library fetched successfully",
    );
  }

  @Get("versions/:versionId/clauses")
  @ApiOperation({ summary: "Get the clause tree for a standard version." })
  @ApiOkResponse({ description: "Clause tree nodes", isArray: true })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: standardsPermission.subject,
    actions: [PermissionEnum.READ],
  })
  async getVersionClauses(
    @Param() params: StandardVersionIdParamDto,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.clauseService.getTree(params.versionId),
      res,
      "Clause tree fetched successfully",
    );
  }

  @Get("clauses/search")
  @ApiOperation({
    summary: "Search clauses by number or title for pickers.",
  })
  @ApiOkResponse({ description: "Matching clauses", isArray: true })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({
    subject: standardsPermission.subject,
    actions: [PermissionEnum.READ],
  })
  async searchClauses(
    @Req() req: { query?: { q?: string; limit?: string } },
    @Res() res: Response,
  ) {
    const q = req.query?.q ?? "";
    const limit = req.query?.limit ? Number(req.query.limit) : 25;
    return formatResponse(
      this.logger,
      this.clauseService.search(String(q), limit),
      res,
      "Clauses searched successfully",
    );
  }

  @Get("clauses/:id")
  @ApiOperation({
    summary: "Get one clause including private licensed text when authorized.",
  })
  @ApiOkResponse({ description: "Clause detail" })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: standardsPermission.subject,
    actions: [PermissionEnum.READ],
  })
  async getClause(@Param() params: ClauseIdParamDto, @Res() res: Response) {
    return formatResponse(
      this.logger,
      this.clauseService.getClause(params.id, { includeLicensedText: true }),
      res,
      "Clause fetched successfully",
    );
  }

  @Put("clauses/:id/applicability")
  @ApiOperation({ summary: "Mark a clause applicable or not for this organization." })
  @ApiBody({ type: SetClauseApplicabilityDto })
  @ApiOkResponse({ description: "Updated clause" })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: standardLibraryPermission.subject,
    actions: [PermissionEnum.UPDATE],
  })
  async setApplicability(
    @Param() params: ClauseIdParamDto,
    @Body() dto: SetClauseApplicabilityDto,
    @Req() req,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.clauseService.setApplicability(
        params.id,
        dto.applicable,
        dto.justification,
        req.user,
      ),
      res,
      "Clause applicability updated successfully",
    );
  }

  @Put("clauses/:id/licensed-text")
  @ApiOperation({ summary: "Store private licensed clause text." })
  @ApiBody({ type: SetClauseLicensedTextDto })
  @ApiOkResponse({ description: "Updated clause" })
  @hasPermission({
    subject: standardLibraryPermission.subject,
    actions: [PermissionEnum.UPDATE],
  })
  async setLicensedText(
    @Param() params: ClauseIdParamDto,
    @Body() dto: SetClauseLicensedTextDto,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.clauseService.setLicensedText(
        params.id,
        dto.licensedText ?? null,
      ),
      res,
      "Licensed text updated successfully",
    );
  }

  @Put("versions/:versionId/current")
  @ApiOperation({ summary: "Mark this version as the current one for its standard." })
  @ApiOkResponse({ description: "Updated version" })
  @hasPermission({
    subject: standardLibraryPermission.subject,
    actions: [PermissionEnum.UPDATE],
  })
  async setVersionCurrent(
    @Param() params: StandardVersionIdParamDto,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.clauseService.setVersionCurrent(params.versionId),
      res,
      "Standard version marked current successfully",
    );
  }

  @Post("import")
  @ApiOperation({ summary: "Import or update a standard version from a JSON file." })
  @ApiBody({ type: ImportStandardDto })
  @ApiOkResponse({ type: ImportStandardResultDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: standardLibraryPermission.subject,
    actions: [PermissionEnum.CREATE],
  })
  async importStandard(@Body() body: ImportStandardDto, @Res() res: Response) {
    const bytes = Buffer.byteLength(JSON.stringify(body), "utf8");
    if (bytes > MAX_IMPORT_BYTES) {
      throw new BadRequestException(standardsLibraryHttpError("STANDARDS_011"));
    }
    const importer = new ClauseTreeImporter(this.entityManager);
    return formatResponse(
      this.logger,
      importer.importFromObject(body),
      res,
      "Standard import completed successfully",
    );
  }
}