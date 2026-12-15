import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Document } from '../document/document.entity';
import { DocumentVersion } from '../document/document-version.entity';
import { ClauseEvidenceLink } from '../evidence/entities/clause-evidence-link.entity';
import { CrosswalkModule } from '../crosswalk/crosswalk.module';
import { PermissionModule } from '../permissions/permission.module';
import { ClauseApplicability } from '../standards/entities/clause-applicability.entity';
import { Clause } from '../standards/entities/clause.entity';
import { StandardVersion } from '../standards/entities/standard-version.entity';
import { User } from '../user/user.entity';
import { BinderQuery } from './binder-query';
import { ClauseOwner } from './entities/clause-owner.entity';
import { EvidenceBinderSettings } from './entities/evidence-binder-settings.entity';
import { EvidenceCandidateDismissal } from './entities/evidence-candidate-dismissal.entity';
import { EvidenceBinderController } from './evidence-binder.controller';
import { EvidenceBinderService } from './evidence-binder.service';

@Module({
  imports: [
    CrosswalkModule,
    PermissionModule,
    TypeOrmModule.forFeature([
      Clause,
      ClauseApplicability,
      ClauseEvidenceLink,
      ClauseOwner,
      EvidenceBinderSettings,
      EvidenceCandidateDismissal,
      StandardVersion,
      Document,
      DocumentVersion,
      User,
    ]),
  ],
  controllers: [EvidenceBinderController],
  providers: [EvidenceBinderService, BinderQuery],
  exports: [EvidenceBinderService],
})
export class EvidenceBinderModule {}