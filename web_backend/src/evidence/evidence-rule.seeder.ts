import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { ClauseService } from '../standards/clause.service';
import { EvidenceMappingRule } from './entities/evidence-mapping-rule.entity';
import { EvidenceRecordRegistry } from './evidence-record.registry';

@Injectable()
export class EvidenceRuleSeeder implements OnApplicationBootstrap {
  private readonly logger = new Logger(EvidenceRuleSeeder.name);

  constructor(
    private readonly registry: EvidenceRecordRegistry,
    private readonly clauseService: ClauseService,
    @InjectRepository(EvidenceMappingRule)
    private readonly ruleRepository: Repository<EvidenceMappingRule>,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.seed();
  }

  async seed(): Promise<void> {
    const now = Date.now();
    for (const def of this.registry.list()) {
      for (const ref of def.defaultClauses) {
        const clause = await this.clauseService.resolveRef(ref);
        if (!clause) {
          this.logger.warn(
            `Skipping default rule ${def.type} → ${ref}: clause not resolved`,
          );
          continue;
        }
        const anyRow = await this.ruleRepository
          .createQueryBuilder('r')
          .where('r.record_type = :recordType', { recordType: def.type })
          .andWhere('r.clause_id = :clauseId', { clauseId: clause.id })
          .getOne();
        if (anyRow) {
          continue;
        }
        await this.ruleRepository.save(
          this.ruleRepository.create({
            id: uuidv4(),
            recordType: def.type,
            clauseId: clause.id,
            enabled: true,
            createdById: null,
            createdAt: now,
            updatedAt: now,
            deleted: false,
          }),
        );
        this.logger.log(
          `Seeded evidence rule ${def.type} → ${ref} (${clause.id})`,
        );
      }
    }
  }
}