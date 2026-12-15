import { Controller, Get, Logger, Res } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { hasPermission } from '../authentication/permission.decorator';
import { UnauthorizedResponseDto } from '../authentication/auth.dto';
import { dataResidencyPermission } from '../permissions/permissions';
import { formatResponse } from '../util/helper-util';
import { DataResidencyReportDto } from './dtos';
import { ResidencyService } from './residency.service';

@ApiTags('System')
@ApiBearerAuth()
@Controller('system')
export class ResidencyController {
  private readonly logger = new Logger(ResidencyController.name);

  constructor(private readonly residency: ResidencyService) {}

  @Get('data-residency')
  @ApiOperation({
    summary: 'Report whether this installation keeps data in Canada.',
  })
  @ApiOkResponse({ type: DataResidencyReportDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({
    subject: dataResidencyPermission.subject,
    actions: ['read'],
  })
  async getReport(@Res() res) {
    return formatResponse(
      this.logger,
      this.residency.buildReport(),
      res,
      'Data residency report',
    );
  }
}