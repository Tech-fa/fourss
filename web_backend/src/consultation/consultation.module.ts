import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PermissionModule } from '../permissions/permission.module';
import { ConsultationController } from './consultation.controller';
import { ConsultationService } from './consultation.service';
import { ConsultationRecord } from './entities/consultation-record.entity';
import { ConsultationParticipant } from './entities/consultation-participant.entity';
import { ConsultationRecordRegistry } from './consultation-record.registry';
import { ConsultationEvidenceRegistration } from './consultation.evidence-registration';

@Global()
@Module({
  imports: [
    PermissionModule,
    TypeOrmModule.forFeature([ConsultationRecord, ConsultationParticipant]),
  ],
  controllers: [ConsultationController],
  providers: [
    ConsultationService,
    ConsultationRecordRegistry,
    ConsultationEvidenceRegistration,
  ],
  exports: [ConsultationService, ConsultationRecordRegistry],
})
export class ConsultationModule {}