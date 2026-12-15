import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { HazardRiskAssessmentLink } from './entities/hazard-risk-assessment-link.entity';
import { RiskAssessment } from '../risk/entities/risk-assessment.entity';
import { Risk } from '../risk/entities/risk.entity';
import { hazardHttpError } from './hazard.errors';

@Injectable()
export class HazardRiskAssessmentLinkService {
  constructor(
    @InjectRepository(HazardRiskAssessmentLink)
    private readonly linkRepository: Repository<HazardRiskAssessmentLink>,
    @InjectRepository(RiskAssessment)
    private readonly riskAssessmentRepository: Repository<RiskAssessment>,
    @InjectRepository(Risk)
    private readonly riskRepository: Repository<Risk>,
  ) {}

  async findByHazardId(hazardId: string): Promise<HazardRiskAssessmentLink[]> {
    return this.linkRepository.find({
      where: { hazardId },
      relations: ['riskAssessment'],
    });
  }

  async findByAssessmentId(
    assessmentId: string,
  ): Promise<HazardRiskAssessmentLink[]> {
    return this.linkRepository.find({
      where: { riskAssessmentId: assessmentId },
      relations: ['hazard'],
    });
  }

  /** Replace all risk-assessment links for one hazard (create/update hazard). */
  async syncRiskAssessmentLinks(
    hazardId: string,
    riskAssessmentIds: string[],
  ): Promise<void> {
    const unique = [...new Set(riskAssessmentIds)];
    const existing = await this.findByHazardId(hazardId);
    const removedAssessmentIds = existing
      .map((link) => link.riskAssessmentId)
      .filter((id) => !unique.includes(id));
    for (const assessmentId of removedAssessmentIds) {
      await this.clearHazardOnRisks(assessmentId, [hazardId]);
    }
    if (unique.length) {
      const count = await this.riskAssessmentRepository.count({
        where: { id: In(unique), deleted: false },
      });
      if (count !== unique.length) {
        throw hazardHttpError('HAZARD_017');
      }
    }
    await this.linkRepository.delete({ hazardId });
    if (!unique.length) return;
    const now = Date.now();
    await this.linkRepository.save(
      unique.map((riskAssessmentId) =>
        this.linkRepository.create({
          id: uuidv4(),
          hazardId,
          riskAssessmentId,
          createdAt: now,
        }),
      ),
    );
  }

  /** Replace all hazard links for one assessment (create/update assessment). */
  async ensureHazardLinked(
    riskAssessmentId: string,
    hazardId: string,
  ): Promise<void> {
    const existing = await this.linkRepository.findOne({
      where: { riskAssessmentId, hazardId },
    });
    if (existing) return;
    const now = Date.now();
    await this.linkRepository.save(
      this.linkRepository.create({
        id: uuidv4(),
        hazardId,
        riskAssessmentId,
        createdAt: now,
      }),
    );
  }

  private async clearHazardOnRisks(
    riskAssessmentId: string,
    hazardIds: string[],
  ): Promise<void> {
    if (!hazardIds.length) return;
    await this.riskRepository.update(
      {
        riskAssessmentId,
        hazardId: In(hazardIds),
        deleted: false,
      },
      { hazardId: null, updatedAt: Date.now() },
    );
  }

  async syncHazardLinks(
    riskAssessmentId: string,
    hazardIds: string[],
  ): Promise<void> {
    const unique = [...new Set(hazardIds)];
    const existing = await this.findByAssessmentId(riskAssessmentId);
    const removed = existing
      .map((link) => link.hazardId)
      .filter((id) => !unique.includes(id));
    await this.clearHazardOnRisks(riskAssessmentId, removed);
    await this.linkRepository.delete({ riskAssessmentId });
    if (!unique.length) return;
    const now = Date.now();
    await this.linkRepository.save(
      unique.map((hazardId) =>
        this.linkRepository.create({
          id: uuidv4(),
          hazardId,
          riskAssessmentId,
          createdAt: now,
        }),
      ),
    );
  }

  async removeLinksForAssessment(riskAssessmentId: string): Promise<void> {
    await this.linkRepository.delete({ riskAssessmentId });
  }
}