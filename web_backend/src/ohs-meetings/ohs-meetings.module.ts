import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActionsModule } from '../common/actions/actions.module';
import { CommonModule } from '../common/common.module';
import { ImmediateAction } from '../common/immediate-action.entity';
import { ExportModule } from '../export/export.module';
import { OhsMeetingEvidenceRegistration } from '../evidence/registrations/ohs-meeting.evidence-registration';
import { PermissionModule } from '../permissions/permission.module';
import { QueueModule } from '../queue/queue.module';
import { SignaturesModule } from '../signatures/signatures.module';
import { Signature } from '../signatures/signature.entity';
import { SitesModule } from '../sites/sites.module';
import { TeamMember } from '../teams/team-member.entity';
import { TeamModule } from '../teams/team.module';
import { User } from '../user/user.entity';
import { OhsMeetingAgendaItem } from './entities/ohs-meeting-agenda-item.entity';
import { OhsMeetingAttendee } from './entities/ohs-meeting-attendee.entity';
import { OhsMeetingInput } from './entities/ohs-meeting-input.entity';
import { OhsMeeting } from './entities/ohs-meeting.entity';
import { OhsMeetingsController } from './ohs-meetings.controller';
import { OhsMeetingsService } from './ohs-meetings.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      OhsMeeting,
      OhsMeetingAgendaItem,
      OhsMeetingAttendee,
      OhsMeetingInput,
      User,
      TeamMember,
      ImmediateAction,
      Signature,
    ]),
    CommonModule,
    PermissionModule,
    TeamModule,
    SitesModule,
    ActionsModule,
    SignaturesModule,
    ExportModule,
    QueueModule,
  ],
  controllers: [OhsMeetingsController],
  providers: [OhsMeetingsService, OhsMeetingEvidenceRegistration],
  exports: [OhsMeetingsService],
})
export class OhsMeetingsModule {}