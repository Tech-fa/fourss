import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CommonModule } from '../common/common.module';
import { DocumentModule } from '../document/document.module';
import { Document } from '../document/document.entity';
import { DocumentAiSource } from '../document/document-ai-source.entity';
import { GapModule } from '../gap/gap.module';
import { GapItem } from '../gap/entities/gap-item.entity';
import { GapQuestion } from '../gap/entities/gap-question.entity';
import { GapScaleLevel } from '../gap/entities/gap-scale-level.entity';
import { GapTemplate } from '../gap/entities/gap-template.entity';
import { PermissionModule } from '../permissions/permission.module';
import { QueueModule } from '../queue/queue.module';
import { StandardsModule } from '../standards/standards.module';
import { Clause } from '../standards/entities/clause.entity';
import { User } from '../user/user.entity';
import { AiController } from './ai.controller';
import { ReadinessScanController } from './readiness-scan.controller';
import { ReadinessScanService } from './readiness-scan.service';
import { AiReadinessScan } from './entities/ai-readiness-scan.entity';
import { AiGapFinding } from './entities/ai-gap-finding.entity';
import { AiService } from './ai.service';
import { AiSettingsService } from './ai-settings.service';
import { AiCallLogService } from './ai-call-log.service';
import { AiCitationService } from './ai-citation.service';
import { AiFeatureGuard } from './ai-feature.guard';
import { AiCallLogInterceptor } from './ai-call-log.interceptor';
import { HumanDecisionGuard } from './human-decision.guard';
import { AiSettings } from './entities/ai-settings.entity';
import { AiCallLog } from './entities/ai-call-log.entity';
import { AiCitation } from './entities/ai-citation.entity';
import { AiClauseSuggestion } from './entities/ai-clause-suggestion.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      AiSettings,
      AiCallLog,
      AiCitation,
      AiClauseSuggestion,
      AiReadinessScan,
      AiGapFinding,
      Document,
      DocumentAiSource,
      Clause,
      GapItem,
      GapQuestion,
      GapTemplate,
      GapScaleLevel,
      User,
    ]),
    CommonModule,
    GapModule,
    PermissionModule,
    QueueModule,
    StandardsModule,
    forwardRef(() => DocumentModule),
  ],
  controllers: [AiController, ReadinessScanController],
  providers: [
    AiService,
    ReadinessScanService,
    AiSettingsService,
    AiCallLogService,
    AiCitationService,
    AiFeatureGuard,
    AiCallLogInterceptor,
    HumanDecisionGuard,
  ],
  exports: [
    AiSettingsService,
    AiCallLogService,
    AiFeatureGuard,
    AiCallLogInterceptor,
    HumanDecisionGuard,
    AiCitationService,
  ],
})
export class AiModule {}