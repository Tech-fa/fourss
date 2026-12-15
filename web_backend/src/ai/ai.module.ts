import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DocumentModule } from '../document/document.module';
import { Document } from '../document/document.entity';
import { DocumentAiSource } from '../document/document-ai-source.entity';
import { PermissionModule } from '../permissions/permission.module';
import { QueueModule } from '../queue/queue.module';
import { StandardsModule } from '../standards/standards.module';
import { Clause } from '../standards/entities/clause.entity';
import { AiController } from './ai.controller';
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
      Document,
      DocumentAiSource,
      Clause,
    ]),
    PermissionModule,
    QueueModule,
    StandardsModule,
    forwardRef(() => DocumentModule),
  ],
  controllers: [AiController],
  providers: [
    AiService,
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