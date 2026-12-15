import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  OpenNonconformityRef,
  registerClauseFindingsProvider,
} from '../evidence-binder/clause-findings.provider';
import { NCStatus } from './entities/non-conformity.entity';
import { NcClause } from './entities/nc-clause.entity';

@Injectable()
export class NcClauseFindingsRegistration {
  constructor(
    @InjectRepository(NcClause)
    private readonly ncClauseRepository: Repository<NcClause>,
  ) {}

  register(): void {
    registerClauseFindingsProvider({
      openNonconformitiesByClause: (clauseIds, teamIds) =>
        this.openNonconformitiesByClause(clauseIds, teamIds),
    });
  }

  async openNonconformitiesByClause(
    clauseIds: string[],
    teamIds: number[],
  ): Promise<Map<string, OpenNonconformityRef[]>> {
    const map = new Map<string, OpenNonconformityRef[]>();
    for (const id of clauseIds) {
      map.set(id, []);
    }
    if (clauseIds.length === 0 || teamIds.length === 0) {
      return map;
    }

    const rows = await this.ncClauseRepository
      .createQueryBuilder('ncClause')
      .innerJoin('ncClause.nonConformity', 'nc')
      .innerJoin('ncClause.clause', 'clause')
      .select([
        'clause.id AS clauseId',
        'nc.id AS id',
        'nc.name AS title',
        'nc.status AS status',
      ])
      .where('clause.id IN (:...clauseIds)', { clauseIds })
      .andWhere('nc.deleted = :deleted', { deleted: false })
      .andWhere('nc.status = :open', { open: NCStatus.OPEN })
      .andWhere('nc.teamId IN (:...teamIds)', { teamIds })
      .getRawMany<{ clauseId: string; id: string; title: string; status: string }>();

    for (const row of rows) {
      const list = map.get(row.clauseId) ?? [];
      list.push({ id: row.id, title: row.title, status: row.status });
      map.set(row.clauseId, list);
    }
    return map;
  }
}