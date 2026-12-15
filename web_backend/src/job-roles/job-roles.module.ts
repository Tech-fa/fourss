import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JobRole } from './entities/job-role.entity';
import { UserJobRole } from './entities/user-job-role.entity';
import { JobRolesController } from './job-roles.controller';
import { JobRolesService } from './job-roles.service';
import { User } from '../user/user.entity';

@Module({
  imports: [TypeOrmModule.forFeature([JobRole, UserJobRole, User])],
  controllers: [JobRolesController],
  providers: [JobRolesService],
  exports: [JobRolesService],
})
export class JobRolesModule {}