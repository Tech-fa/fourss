import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ChecklistQuestionClause } from '../audit/entities/checklist-question-clause.entity';
import { ChecklistQuestionDefinition } from '../audit/entities/checklist-question-definition.entity';
import { CommonModule } from '../common/common.module';
import { Document } from '../document/document.entity';
import { ExportModule } from '../export/export.module';
import { ClauseEvidenceLink } from '../evidence/entities/clause-evidence-link.entity';
import { PermissionModule } from '../permissions/permission.module';
import { Clause } from '../standards/entities/clause.entity';
import { StandardVersion } from '../standards/entities/standard-version.entity';
import { ClauseReferenceRegistry } from '../standards/clause-references';
import { StandardsModule } from '../standards/standards.module';
import {
  ChecklistQuestionClauseReferenceProvider,
  EvidenceLinkClauseReferenceProvider,
} from './clause-reference.providers';
import { CorEquivalencyService } from './cor-equivalency.service';
import { CrosswalkController } from './crosswalk.controller';
import { CrosswalkService } from './crosswalk.service';
import { ClauseCrosswalk } from './entities/clause-crosswalk.entity';
import { CorEquivalencyDocument } from './entities/cor-equivalency-document.entity';
import { StandardTransitionItem } from './entities/standard-transition-item.entity';
import { StandardTransition } from './entities/standard-transition.entity';
import { TransitionService } from './transition.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ClauseCrosswalk,
      StandardTransition,
      StandardTransitionItem,
      CorEquivalencyDocument,
      Clause,
      StandardVersion,
      ClauseEvidenceLink,
      ChecklistQuestionClause,
      ChecklistQuestionDefinition,
      Document,
    ]),
    CommonModule,
    PermissionModule,
    ExportModule,
    StandardsModule,
  ],
  controllers: [CrosswalkController],
  providers: [
    ClauseReferenceRegistry,
    CrosswalkService,
    TransitionService,
    CorEquivalencyService,
    ChecklistQuestionClauseReferenceProvider,
    EvidenceLinkClauseReferenceProvider,
  ],
  exports: [CrosswalkService, ClauseReferenceRegistry],
})
export class CrosswalkModule {}