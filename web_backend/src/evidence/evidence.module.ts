import { Global, Module } from '@nestjs/common';
import { EvidenceRecordRegistry } from './evidence-record.registry';

@Global()
@Module({
  providers: [EvidenceRecordRegistry],
  exports: [EvidenceRecordRegistry],
})
export class EvidenceModule {}