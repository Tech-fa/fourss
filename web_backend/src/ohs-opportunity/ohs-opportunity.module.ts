import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActionsModule } from '../common/actions/actions.module';
import { ImmediateAction } from '../common/immediate-action.entity';
import { PermissionModule } from '../permissions/permission.module';
import { RiskAssessment } from '../risk/entities/risk-assessment.entity';
import { TeamMember } from '../teams/team-member.entity';
import { TeamModule } from '../teams/team.module';
import { User } from '../user/user.entity';
import { OhsOpportunityEvidenceRegistration } from '../evidence/registrations/ohs-opportunity.evidence-registration';
import { OhsOpportunity } from './entities/ohs-opportunity.entity';
import { OhsOpportunityController } from './ohs-opportunity.controller';
import { OhsOpportunityService } from './ohs-opportunity.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      OhsOpportunity,
      TeamMember,
      RiskAssessment,
      ImmediateAction,
      User,
    ]),
    PermissionModule,
    TeamModule,
    ActionsModule,
  ],
  controllers: [OhsOpportunityController],
  providers: [OhsOpportunityService, OhsOpportunityEvidenceRegistration],
  exports: [OhsOpportunityService],
})
export class OhsOpportunityModule {}