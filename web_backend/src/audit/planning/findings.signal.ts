import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  AuditFinding,
  AuditFindingClassification,
} from '../entities/audit-finding.entity';
import { AuditInstance } from '../entities/audit-instance.entity';
import { AuditProgramScheduleEntry } from '../entities/audit-program-schedule-entry.entity';
import { processRowKey } from '../coverage';
import {
  AuditPlanningSignalRegistry,
  PlanningSubject,
} from './audit-planning-signal-registry';

export const FINDINGS_SIGNAL_CAP = 4;

export function findingsPointsFromCount(params: {
  majorCount: number;
  otherNonConformityCount: number;
}): number {
  const raw = params.majorCount * 2 + params.otherNonConformityCount;
  return Math.min(FINDINGS_SIGNAL_CAP, raw);
}

@Injectable()
export class AuditFindingsPlanningSignal {
  constructor(
    @InjectRepository(AuditFinding)
    private readonly findingRepository: Repository<AuditFinding>,
    @InjectRepository(AuditInstance)
    private readonly instanceRepository: Repository<AuditInstance>,
    @InjectRepository(AuditProgramScheduleEntry)
    private readonly scheduleRepository: Repository<AuditProgramScheduleEntry>,
    private readonly registry: AuditPlanningSignalRegistry,
  ) {
    this.registry.register({
      key: 'findings',
      labelKey: 'audit.planning.signals.findings',
      appliesTo: ['site', 'process'],
      points: (subject, since) => this.points(subject, since),
    });
  }

  private async points(
    subject: PlanningSubject,
    since: Date,
  ): Promise<{ points: number; detail: string }> {
    const sinceMs = since.getTime();
    const qb = this.findingRepository
      .createQueryBuilder('f')
      .innerJoinAndSelect('f.auditInstance', 'i')
      .innerJoinAndSelect('f.grade', 'g')
      .where('f.classification = :nc', {
        nc: AuditFindingClassification.NON_CONFORMITY,
      })
      .andWhere('i.deleted = false')
      .andWhere('COALESCE(i.end_date, i.start_date) >= :since', {
        since: sinceMs,
      })
      .andWhere('i.audit_program_id = :programId', {
        programId: subject.auditProgramId,
      });

    if (subject.type === 'site') {
      qb.andWhere('i.site_id = :siteId', { siteId: subject.siteId });
    } else {
      const entries = await this.scheduleRepository
        .createQueryBuilder('e')
        .where('e.deleted = false')
        .andWhere('e.audit_program_id = :programId', {
          programId: subject.auditProgramId,
        })
        .getMany();
      const matchingInstanceIds = new Set<string>();
      for (const entry of entries) {
        if (processRowKey(entry.process) !== processRowKey(subject.processName)) {
          continue;
        }
        if (entry.auditInstanceId) {
          matchingInstanceIds.add(entry.auditInstanceId);
        }
      }
      const instanceIds = [...matchingInstanceIds];
      if (!instanceIds.length) {
        return { points: 0, detail: 'No audits linked to this process name.' };
      }
      qb.andWhere('i.id IN (:...instanceIds)', { instanceIds });
    }

    const findings = await qb.getMany();
    let major = 0;
    let other = 0;
    const labels: string[] = [];
    for (const finding of findings) {
      if (finding.grade.code === 'major_nc') {
        major += 1;
        labels.push(`${finding.title} (major NC)`);
      } else {
        other += 1;
        labels.push(`${finding.title} (${finding.grade.name})`);
      }
    }
    const points = findingsPointsFromCount({
      majorCount: major,
      otherNonConformityCount: other,
    });
    if (!labels.length) {
      return { points: 0, detail: 'No nonconformity findings in the last 12 months.' };
    }
    return { points, detail: labels.join('; ') };
  }
}