import {
  Body,
  Controller,
  Get,
  Logger,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { hasPermission } from '../authentication/permission.decorator';
import { signaturesPermission } from '../permissions/permissions';
import { UserRequest } from '../permissions/dto';
import {
  CatalogErrorResponseDto,
  UnauthorizedResponseDto,
} from '../authentication/auth.dto';
import { formatResponse } from '../util/helper-util';
import {
  CreateSignatureDto,
  ListSignaturesQueryDto,
  SignatureResponseDto,
} from './dtos';
import { SignatureService } from './signature.service';

@ApiTags('Signatures')
@ApiBearerAuth()
@Controller('signatures')
export class SignaturesController {
  private readonly logger = new Logger(SignaturesController.name);

  constructor(private readonly signatures: SignatureService) {}

  @Get()
  @ApiOperation({ summary: 'List immutable signatures for one record.' })
  @ApiOkResponse({ type: SignatureResponseDto, isArray: true })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({ subject: signaturesPermission.subject, actions: ['read'] })
  list(
    @Query() query: ListSignaturesQueryDto,
    @Req() req: Request & { user: UserRequest },
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.signatures.listFor(req.user, query.recordType, query.recordId),
      res,
      'GET /signatures',
    );
  }

  @Post()
  @ApiOperation({ summary: 'Add a typed or drawn signature when direct signing is allowed.' })
  @ApiOkResponse({ type: SignatureResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({ subject: signaturesPermission.subject, actions: ['create'] })
  create(
    @Body() dto: CreateSignatureDto,
    @Req() req: Request & { user: UserRequest },
    @Res() res: Response,
  ) {
    const ip =
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.socket.remoteAddress ||
      undefined;
    const userAgent = req.headers['user-agent'];
    return formatResponse(
      this.logger,
      this.signatures.createDirect(req.user, dto, ip, userAgent),
      res,
      'POST /signatures',
    );
  }
}