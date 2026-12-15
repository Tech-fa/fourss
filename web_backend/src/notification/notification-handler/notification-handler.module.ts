import { Module } from "@nestjs/common";
import { NotificationHandlerService } from "./notification-handler.service";
import { QueueModule } from "../../queue/queue.module";
import { CommonModule } from "../../common/common.module";
import { NotificationModule } from "../notification.module";
import { UsersModule } from "../../user/user.module";
import { PermissionModule } from "../../permissions/permission.module";
import { TeamModule } from "../../teams/team.module";
import { DocumentModule } from "../../document/document.module";
import { DocumentService } from "../../document/document.service";
import { RiskModule } from "../../risk/risk.module";
import { RiskService } from "../../risk/risk.service";
import { WorkerConcernsModule } from "../../worker-concerns/worker-concerns.module";
import { WorkerConcernsService } from "../../worker-concerns/worker-concerns.service";
import { LegalModule } from "../../legal/legal.module";
import { LegalService } from "../../legal/legal.service";
import { GapModule } from "../../gap/gap.module";
import { GapService } from "../../gap/gap.service";
import { OhsOpportunityModule } from "../../ohs-opportunity/ohs-opportunity.module";
import { OhsOpportunityService } from "../../ohs-opportunity/ohs-opportunity.service";
import { OhsMeetingsModule } from "../../ohs-meetings/ohs-meetings.module";
import { OhsMeetingsService } from "../../ohs-meetings/ohs-meetings.service";
import { ActionsModule } from "../../common/actions/actions.module";
import { ActionChangeRequestService } from "../../common/actions/action-change-request.service";
import { UsersService } from "../../user/user.service";
import { PermissionService } from "../../permissions/permission.service";
import { TeamService } from "../../teams/team.service";
import { SERVICE_MAP } from "../../service-mapping/service.map";

@Module({
  imports: [
    QueueModule,
    CommonModule,
    NotificationModule,
    UsersModule,
    PermissionModule,
    TeamModule,
    DocumentModule,
    RiskModule,
    WorkerConcernsModule,
    LegalModule,
    GapModule,
    OhsOpportunityModule,
    OhsMeetingsModule,
    ActionsModule,
  ],
  providers: [
    NotificationHandlerService,
    {
      provide: SERVICE_MAP,
      useFactory: (
        documentService: DocumentService,
        usersService: UsersService,
        permissionService: PermissionService,
        teamService: TeamService,
        riskService: RiskService,
        workerConcernsService: WorkerConcernsService,
        legalService: LegalService,
        gapService: GapService,
        ohsOpportunityService: OhsOpportunityService,
        ohsMeetingsService: OhsMeetingsService,
        actionChangeRequestService: ActionChangeRequestService,
      ) => ({
        documents: documentService,
        user: usersService,
        permission: permissionService,
        teams: teamService,
        risk: riskService,
        worker_concerns: workerConcernsService,
        legal: legalService,
        gap_assessments: gapService,
        ohs_opportunity: ohsOpportunityService,
        ohs_meetings: ohsMeetingsService,
        actions: actionChangeRequestService,
      }),
      inject: [
        DocumentService,
        UsersService,
        PermissionService,
        TeamService,
        RiskService,
        WorkerConcernsService,
        LegalService,
        GapService,
        OhsOpportunityService,
        OhsMeetingsService,
        ActionChangeRequestService,
      ],
    },
  ],
  exports: [NotificationHandlerService],
})
export class NotificationHandlerModule {}