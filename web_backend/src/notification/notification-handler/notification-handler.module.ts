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
import { LegalModule } from "../../legal/legal.module";
import { LegalService } from "../../legal/legal.service";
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
    LegalModule,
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
        legalService: LegalService,
      ) => ({
        documents: documentService,
        user: usersService,
        permission: permissionService,
        teams: teamService,
        risk: riskService,
        legal: legalService,
      }),
      inject: [
        DocumentService,
        UsersService,
        PermissionService,
        TeamService,
        RiskService,
        LegalService,
      ],
    },
  ],
  exports: [NotificationHandlerService],
})
export class NotificationHandlerModule {}
