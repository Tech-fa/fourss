import { Body, Controller, Get, Logger, Put, Req, Res } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { hasPermission } from '../authentication/permission.decorator';
import { organizationProfilePermission } from '../permissions/permissions';
import { formatResponse } from '../util/helper-util';
import { UpdateOrganizationProfileDto } from './dtos';
import { ProfileService } from './profile.service';

@ApiTags('Organization')
@ApiBearerAuth()
@Controller('organization/profile')
export class ProfileController {
  private readonly logger = new Logger(ProfileController.name);

  constructor(private readonly profileService: ProfileService) {}

  @Get()
  @ApiOperation({ summary: 'Get organization profile' })
  @hasPermission({
    subject: organizationProfilePermission.subject,
    actions: ['read'],
  })
  async getProfile(@Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.profileService.getProfile(req.user),
      res,
      'Organization profile fetched successfully',
    );
  }

  @Put()
  @ApiOperation({ summary: 'Update organization profile' })
  @hasPermission({
    subject: organizationProfilePermission.subject,
    actions: ['update'],
  })
  async updateProfile(
    @Body() dto: UpdateOrganizationProfileDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.profileService.updateProfile(dto, req.user),
      res,
      'Organization profile updated successfully',
    );
  }
}