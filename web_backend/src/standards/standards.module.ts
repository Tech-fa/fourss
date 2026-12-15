import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { CommonModule } from "../common/common.module";
import { DocumentContributor } from "../document/document-contributor.entity";
import { DocumentChecklist } from "../document/document-checklist.entity";
import { DocumentChecklistQuestion } from "../document/document-checklist-question.entity";
import { DocumentVersion } from "../document/document-version.entity";
import { Document } from "../document/document.entity";
import { Clause } from "./entities/clause.entity";
import { ClauseApplicability } from "./entities/clause-applicability.entity";
import { ClauseDocumentedInformation } from "./entities/clause-documented-information.entity";
import { ClauseScoring } from "./entities/clause-scoring.entity";
import { Standard } from "./entities/standard.entity";
import { StandardVersion } from "./entities/standard-version.entity";
import { ClauseService } from "./clause.service";
import { LibraryController } from "./library.controller";
import { StandardImplementationDocument } from "./standard-implementation-document.entity";
import { StandardImplementationShare } from "./standard-implementation-share.entity";
import { StandardImplementation } from "./standard-implementation.entity";
import { StandardShareController } from "./standard-share.controller";
import { StandardShareService } from "./standard-share.service";
import { StandardsCatalogService } from "./standards-catalog.service";
import { StandardsController } from "./standards.controller";
import { StandardsService } from "./standards.service";

@Module({
  imports: [
    CommonModule,
    TypeOrmModule.forFeature([
      Standard,
      StandardVersion,
      Clause,
      ClauseScoring,
      ClauseDocumentedInformation,
      ClauseApplicability,
      StandardImplementation,
      StandardImplementationDocument,
      StandardImplementationShare,
      Document,
      DocumentVersion,
      DocumentContributor,
      DocumentChecklist,
      DocumentChecklistQuestion,
    ]),
  ],
  controllers: [StandardsController, StandardShareController, LibraryController],
  providers: [
    StandardsService,
    StandardsCatalogService,
    ClauseService,
    StandardShareService,
  ],
  exports: [StandardsService, StandardsCatalogService, ClauseService],
})
export class StandardsModule {}