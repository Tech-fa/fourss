import {
  BadRequestException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { readFileSync } from 'fs';
import { join } from 'path';
import { v4 as uuidv4 } from 'uuid';
import {
  LegalInstrument,
  LegalInstrumentType,
  LegalJurisdiction,
} from './entities/legal-instrument.entity';
import {
  LegalPackSector,
  LegalRequirement,
  LegalRequirementReviewStatus,
} from './entities/legal-requirement.entity';
import { LegalTopic } from './entities/legal-topic.entity';
import { LegalPackFile, LegalPackSector as PackSector } from './packs/pack.schema';
import { legalHttpError } from './legal.errors';

const ONTARIO_PACK_PATH = join(__dirname, 'packs', 'ontario.pack.json');

export type LoadOntarioSector = 'industrial' | 'construction';

@Injectable()
export class LegalPackService {
  private readonly logger = new Logger(LegalPackService.name);

  constructor(
    @InjectRepository(LegalInstrument)
    private readonly instrumentRepository: Repository<LegalInstrument>,
    @InjectRepository(LegalRequirement)
    private readonly requirementRepository: Repository<LegalRequirement>,
    @InjectRepository(LegalTopic)
    private readonly topicRepository: Repository<LegalTopic>,
    private readonly dataSource: DataSource,
  ) {}

  readOntarioPackFile(): LegalPackFile {
    const raw = readFileSync(ONTARIO_PACK_PATH, 'utf8');
    return JSON.parse(raw) as LegalPackFile;
  }

  private now = () => Date.now();
  private newId = () => uuidv4();

  private mapJurisdiction(j: string): LegalJurisdiction {
    if (j === 'ontario') return LegalJurisdiction.ONTARIO;
    return LegalJurisdiction.FEDERAL;
  }

  private mapInstrumentType(t: string): LegalInstrumentType {
    return t === 'act' ? LegalInstrumentType.ACT : LegalInstrumentType.REGULATION;
  }

  private mapSector(s: PackSector): LegalPackSector {
    if (s === 'industrial') return LegalPackSector.INDUSTRIAL;
    if (s === 'construction') return LegalPackSector.CONSTRUCTION;
    return LegalPackSector.ALL;
  }

  private sectorMatches(
    rowSector: PackSector,
    selected: Set<LoadOntarioSector>,
  ): boolean {
    if (rowSector === 'all') return true;
    if (rowSector === 'industrial') return selected.has('industrial');
    return selected.has('construction');
  }

  async listPacks(): Promise<
    Array<{
      packId: string;
      packVersion: string;
      sectors: LoadOntarioSector[];
      loaded: number;
      pending: number;
      accepted: number;
      rejected: number;
    }>
  > {
    const file = this.readOntarioPackFile();
    const stats = await this.countOntarioPackStats();
    return [
      {
        packId: file.pack_id,
        packVersion: file.pack_version,
        sectors: ['industrial', 'construction'],
        ...stats,
      },
    ];
  }

  private async countOntarioPackStats(): Promise<{
    loaded: number;
    pending: number;
    accepted: number;
    rejected: number;
  }> {
    const rows = await this.requirementRepository
      .createQueryBuilder('r')
      .innerJoin('r.instrument', 'i')
      .where('r.deleted = :deleted', { deleted: false })
      .andWhere('i.pack_key IS NOT NULL')
      .select('r.review_status', 'reviewStatus')
      .addSelect('COUNT(*)', 'cnt')
      .groupBy('r.review_status')
      .getRawMany<{ reviewStatus: string; cnt: string }>();
    const stats = { loaded: 0, pending: 0, accepted: 0, rejected: 0 };
    for (const row of rows) {
      const n = Number(row.cnt) || 0;
      stats.loaded += n;
      if (row.reviewStatus === LegalRequirementReviewStatus.PENDING) {
        stats.pending = n;
      } else if (row.reviewStatus === LegalRequirementReviewStatus.ACCEPTED) {
        stats.accepted = n;
      } else if (row.reviewStatus === LegalRequirementReviewStatus.REJECTED) {
        stats.rejected = n;
      }
    }
    return stats;
  }

  async loadOntarioPack(sectors: LoadOntarioSector[], userId: string): Promise<{
    instrumentsInserted: number;
    requirementsInserted: number;
  }> {
    if (!sectors.length) {
      throw new BadRequestException(legalHttpError('LEGAL_023'));
    }
    const file = this.readOntarioPackFile();
    const selected = new Set(sectors);
    const topics = await this.topicRepository.find({
      where: { deleted: false },
    });
    const topicByName = new Map(
      topics.map((t) => [t.name.toLowerCase(), t]),
    );

    let instrumentsInserted = 0;
    let requirementsInserted = 0;

    await this.dataSource.transaction(async (manager) => {
      const instrumentRepo = manager.getRepository(LegalInstrument);
      const requirementRepo = manager.getRepository(LegalRequirement);
      const now = this.now();

      for (const instrument of file.instruments) {
        let instrumentRow = await instrumentRepo.findOne({
          where: { packKey: instrument.pack_key },
        });
        if (!instrumentRow) {
          instrumentRow = instrumentRepo.create({
            id: this.newId(),
            jurisdiction: this.mapJurisdiction(instrument.jurisdiction),
            instrumentType: this.mapInstrumentType(instrument.instrument_type),
            title: instrument.title,
            citation: instrument.citation,
            issuer: instrument.issuer ?? 'Government of Ontario',
            sourceUrl: instrument.source_url,
            versionLabel: null,
            effectiveDate: null,
            notes: null,
            packKey: instrument.pack_key,
            packVersion: file.pack_version,
            createdById: userId,
            createdAt: now,
            updatedAt: now,
            deleted: false,
          });
          await instrumentRepo.save(instrumentRow);
          instrumentsInserted += 1;
        }

        for (const req of instrument.requirements) {
          if (!this.sectorMatches(req.sector, selected)) {
            continue;
          }
          const existing = await requirementRepo.findOne({
            where: { packKey: req.pack_key },
          });
          if (existing) {
            continue;
          }
          const topic = topicByName.get(req.topic.toLowerCase());
          if (!topic) {
            throw new BadRequestException(legalHttpError('LEGAL_024'));
          }
          const row = requirementRepo.create({
            id: this.newId(),
            instrumentId: instrumentRow.id,
            section: req.section,
            summary: req.summary,
            topicId: topic.id,
            applicability: null,
            applicabilityRationale: null,
            allSites: true,
            ownerId: null,
            teamId: null,
            complianceMethod: null,
            evidenceExpected: null,
            packKey: req.pack_key,
            sector: this.mapSector(req.sector),
            reviewStatus: LegalRequirementReviewStatus.PENDING,
            reviewNote: req.review_note ?? null,
            reviewedById: null,
            reviewedAt: null,
            rejectionReason: null,
            createdById: userId,
            createdAt: now,
            updatedAt: now,
            deleted: false,
          });
          await requirementRepo.save(row);
          requirementsInserted += 1;
        }
      }
    });

    return { instrumentsInserted, requirementsInserted };
  }

}