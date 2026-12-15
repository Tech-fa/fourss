import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RiskAssessment } from '../../risk/entities/risk-assessment.entity';
import { Risk } from '../../risk/entities/risk.entity';
import { RiskRangeScale } from '../../risk/entities/risk-range-scale.entity';
import { bandForScore } from '../../risk/score';
import {
  AuditPlanningSignalRegistry,
  PlanningSubject,
} from './audit-planning-signal-registry';

export type RiskBandRank = 0 | 1 | 2 | 3;

export function riskPointsFromBandRank(rank: RiskBandRank): number {
  return rank;
}

/** Order matrix bands by descending max score; top = 3 points, etc. (D4). */
export function rankRiskBand(
  bandTitle: string,
  orderedBandTitles: string[],
): RiskBandRank {
  const index = orderedBandTitles.indexOf(bandTitle);
  if (index === -1) {
    return 0;
  }
  if (index === 0) {
    return 3;
  }
  if (index === 1) {
    return 2;
  }
  if (index === 2) {
    return 1;
  }
  return 0;
}

@Injectable()
export class AuditRiskPlanningSignal {
  constructor(
    @InjectRepository(RiskAssessment)
    private readonly assessmentRepository: Repository<RiskAssessment>,
    @InjectRepository(Risk)
    private readonly riskRepository: Repository<Risk>,
    @InjectRepository(RiskRangeScale)
    private readonly scaleRepository: Repository<RiskRangeScale>,
    private readonly registry: AuditPlanningSignalRegistry,
  ) {
    this.registry.register({
      key: 'risk',
      labelKey: 'audit.planning.signals.risk',
      appliesTo: ['site'],
      points: (subject, _since) => this.pointsForSite(subject),
    });
  }

  private async pointsForSite(
    subject: PlanningSubject,
  ): Promise<{ points: number; detail: string }> {
    if (subject.type !== 'site') {
      return { points: 0, detail: '' };
    }
    const assessments = await this.assessmentRepository.find({
      where: { siteId: subject.siteId, deleted: false },
      relations: ['riskSetting'],
    });
    if (!assessments.length) {
      return { points: 0, detail: 'No risk assessments for this site.' };
    }

    let bestRank: RiskBandRank = 0;
    const sources: string[] = [];

    for (const assessment of assessments) {
      const scales = await this.scaleRepository.find({
        where: { settingId: assessment.riskSettingId },
        relations: ['range'],
      });
      const bands = scales
        .map((scale) => ({
          min: Number(scale.min),
          max: Number(scale.max),
          title: scale.range.title,
          colour: scale.range.colour,
        }))
        .sort((a, b) => b.max - a.max);
      const orderedTitles = bands.map((b) => b.title);

      const risks = await this.riskRepository.find({
        where: { riskAssessmentId: assessment.id, deleted: false },
        relations: ['currentRpn', 'residualRpn', 'inherentRpn'],
      });
      for (const risk of risks) {
        const rpn = risk.residualRpn ?? risk.currentRpn ?? risk.inherentRpn;
        if (!rpn) {
          continue;
        }
        const score = Number(rpn.score);
        const { band } = bandForScore(
          score,
          bands,
          Number(assessment.riskSetting.operationThreshold),
        );
        if (!band) {
          continue;
        }
        const rank = rankRiskBand(band.title, orderedTitles);
        if (rank > bestRank) {
          bestRank = rank;
        }
        sources.push(`${assessment.name}: ${risk.name} (${band.title})`);
      }
    }

    if (!sources.length) {
      return { points: 0, detail: 'No scored risks on site assessments.' };
    }

    return {
      points: bestRank,
      detail: sources.join('; '),
    };
  }
}