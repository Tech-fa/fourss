import { Module } from "@nestjs/common";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { I18nModule } from "nestjs-i18n";
import * as path from "path";
import { HeaderLocaleResolver } from "./common/resolvers/header-locale.resolver";
import { TypeOrmModule } from "@nestjs/typeorm";
import dbConfiguration from "./db/database";
import { AuthModule } from "./authentication/auth.module";
import { UsersModule } from "./user/user.module";
import { APP_GUARD } from "@nestjs/core";
import { JwtAuthGuard } from "./authentication/jwt-auth.gard";
import { PermissionsGuard } from "./authentication/permission.guard";
import { TeamModule } from "./teams/team.module";
import { DocumentModule } from "./document/document.module";
import { StandardsModule } from "./standards/standards.module";
import { PlaygroundModule } from "./playground/playground.module";
import { DocumentAiIndexHandlerModule } from "./document/handler/document-ai-index-handler.module";
import { CachingModule } from "./cache/cache.module";
import { PermissionModule } from "./permissions/permission.module";
import { HistoryModule } from "./history/history.module";
import { CommonModule } from "./common/common.module";
import { EmailHandlerModule } from "./email-handler/email-handler.module";
import { QueueModule } from "./queue/queue.module";
import { NotificationModule } from "./notification/notification.module";
import { NotificationHandlerModule } from "./notification/notification-handler/notification-handler.module";
import { PermissionHandlerModule } from "./permissions/handler/permission-handler.module";
import { ScheduleModule } from "@nestjs/schedule";
import { User } from "./user/user.entity";
import { Role } from "./permissions/role.entity";
import { Team } from "./teams/team.entity";
import { TeamMember } from "./teams/team-member.entity";
import { BootstrapService } from "./bootstrap.service";
import { AgentHelperModule } from "./agent-helper/agent-helper.module";
import { AuditModule } from "./audit/audit.module";
import { RemindersModule } from "./reminders/reminder.module";
import { NonConformityModule } from "./non-conformities/non-conformity.module";
import { IntegrationModule } from "./integrations/integration.module";
import { RiskModule } from "./risk/risk.module";
import { HazardModule } from "./hazard/hazard.module";
import { InboxModule } from "./inbox/inbox.module";
import { PsychosocialSurveyModule } from "./psychosocial-survey/psychosocial-survey.module";
import { ExportModule } from "./export/export.module";
import { SignaturesModule } from "./signatures/signatures.module";
import { ActionsModule } from "./common/actions/actions.module";
import { SitesModule } from "./sites/sites.module";
import { JobRolesModule } from "./job-roles/job-roles.module";
import { PurgeModule } from "./purge/purge.module";
import { ImportsModule } from "./imports/imports.module";
import { EvidenceModule } from "./evidence/evidence.module";
import { AiModule } from "./ai/ai.module";
import { WorkerConcernsModule } from "./worker-concerns/worker-concerns.module";
import { LegalModule } from "./legal/legal.module";
import { OrganizationModule } from "./organization/organization.module";
import { HoursWorkedModule } from "./hours-worked/hours-worked.module";
import { ContractorsModule } from "./contractors/contractors.module";
import { CrosswalkModule } from "./crosswalk/crosswalk.module";
import { GapModule } from "./gap/gap.module";
import { ConsultationModule } from "./consultation/consultation.module";
import { EvidenceBinderModule } from "./evidence-binder/evidence-binder.module";
import { OhsOpportunityModule } from "./ohs-opportunity/ohs-opportunity.module";
import { OhsMeetingsModule } from "./ohs-meetings/ohs-meetings.module";
import { ResidencyModule } from "./residency/residency.module";

@Module({
  imports: [
    ExportModule,
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [".env.override", ".env.local", ".env", ".env.aws"],
      load: [dbConfiguration],
    }),
    I18nModule.forRoot({
      fallbackLanguage: "en",
      loaderOptions: {
        path: path.join(__dirname, "/i18n/"),
        watch: true,
      },
      resolvers: [HeaderLocaleResolver],
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) =>
        configService.get("database") ?? {},
      inject: [ConfigService],
    }),
    AuthModule,
    UsersModule,
    TeamModule,
    DocumentModule,
    StandardsModule,
    PlaygroundModule,
    DocumentAiIndexHandlerModule,
    CachingModule,
    PermissionModule,
    HistoryModule,
    CommonModule,
    ActionsModule,
    EmailHandlerModule,
    QueueModule,
    NotificationModule,
    NotificationHandlerModule,
    PermissionHandlerModule,
    AuditModule,
    RemindersModule,
    NonConformityModule,
    IntegrationModule,
    RiskModule,
    HazardModule,
    InboxModule,
    PsychosocialSurveyModule,
    LegalModule,
    SignaturesModule,
    SitesModule,
    JobRolesModule,
    PurgeModule,
    ImportsModule,
    EvidenceModule,
    AiModule,
    WorkerConcernsModule,
    ConsultationModule,
    OrganizationModule,
    HoursWorkedModule,
    ContractorsModule,
    CrosswalkModule,
    GapModule,
    EvidenceBinderModule,
    OhsOpportunityModule,
    OhsMeetingsModule,
    ResidencyModule,
    ScheduleModule.forRoot(),
    AgentHelperModule,
    TypeOrmModule.forFeature([User, Role, Team, TeamMember]),
  ],
  controllers: [AppController],
  providers: [
    AppService,
    BootstrapService,
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: PermissionsGuard,
    },
  ],
})
export class AppModule {}
