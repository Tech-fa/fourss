import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AiModule } from '../ai/ai.module';
import { CommonModule } from '../common/common.module';
import { Integration } from '../integrations/integration.entity';
import { IntegrationRevision } from '../integrations/integration-revision.entity';
import { Playground } from '../playground/playground.entity';
import { HostingLocationService } from './hosting-location.service';
import { ResidencyController } from './residency.controller';
import { ResidencyService } from './residency.service';

@Module({
  imports: [
    CommonModule,
    AiModule,
    TypeOrmModule.forFeature([Integration, IntegrationRevision, Playground]),
  ],
  controllers: [ResidencyController],
  providers: [HostingLocationService, ResidencyService],
  exports: [ResidencyService],
})
export class ResidencyModule {}