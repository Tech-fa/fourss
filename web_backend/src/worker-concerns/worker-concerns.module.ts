import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WorkerConcernsController } from './worker-concerns.controller';
import { WorkerConcernsService } from './worker-concerns.service';
import { WorkerConcern } from './entities/worker-concern.entity';
import { WorkerConcernFile } from './entities/worker-concern-file.entity';
import { WorkerConcernSettings } from './entities/worker-concern-settings.entity';
import { PermissionModule } from '../permissions/permission.module';
import { SitesModule } from '../sites/sites.module';
import { TeamModule } from '../teams/team.module';
import { CommonModule } from '../common/common.module';
import { QueueModule } from '../queue/queue.module';
import { CachingModule } from '../cache/cache.module';
import { File } from '../common/file.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      WorkerConcern,
      WorkerConcernFile,
      WorkerConcernSettings,
      File,
    ]),
    PermissionModule,
    SitesModule,
    TeamModule,
    CommonModule,
    QueueModule,
    CachingModule,
  ],
  controllers: [WorkerConcernsController],
  providers: [WorkerConcernsService],
  exports: [WorkerConcernsService],
})
export class WorkerConcernsModule {}