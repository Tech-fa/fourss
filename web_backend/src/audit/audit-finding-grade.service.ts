import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { auditHttpError } from "./audit.errors";
import {
  AuditFindingGrade,
  AuditFindingGradeCategory,
} from "./entities/audit-finding-grade.entity";
import { AuditFinding } from "./entities/audit-finding.entity";
import { defaultAuditFindingGrades } from "./audit.config";

@Injectable()
export class AuditFindingGradeService {
  constructor(
    @InjectRepository(AuditFindingGrade)
    private readonly gradeRepository: Repository<AuditFindingGrade>,
    @InjectRepository(AuditFinding)
    private readonly findingRepository: Repository<AuditFinding>,
  ) {}

  async ensureSeeded(): Promise<void> {
    const now = Date.now();
    for (const [index, row] of defaultAuditFindingGrades.entries()) {
      const existing = await this.gradeRepository.findOne({
        where: { code: row.code },
      });
      if (existing) continue;
      await this.gradeRepository.save(
        this.gradeRepository.create({
          code: row.code,
          name: row.name,
          category: row.category,
          colour: row.colour,
          sortOrder: row.sortOrder,
          isDefault: true,
          createdAt: now + index,
          updatedAt: now + index,
          deleted: false,
        }),
      );
    }
  }

  async list(): Promise<AuditFindingGrade[]> {
    return this.gradeRepository.find({
      where: { deleted: false },
      order: { sortOrder: "ASC" },
    });
  }

  async getById(id: string): Promise<AuditFindingGrade> {
    const grade = await this.gradeRepository.findOne({
      where: { id, deleted: false },
    });
    if (!grade) {
      throw new NotFoundException(auditHttpError("AUDIT_091"));
    }
    return grade;
  }

  async getByIdOrCode(idOrCode: string): Promise<AuditFindingGrade> {
    const grade = await this.gradeRepository.findOne({
      where: [
        { id: idOrCode, deleted: false },
        { code: idOrCode, deleted: false },
      ],
    });
    if (!grade) {
      throw new NotFoundException(auditHttpError("AUDIT_091"));
    }
    return grade;
  }

  async create(input: {
    name: string;
    category: AuditFindingGradeCategory | string;
    colour: string;
    sortOrder?: number;
  }): Promise<AuditFindingGrade> {
    const now = Date.now();
    const maxSort = await this.gradeRepository
      .createQueryBuilder("g")
      .select("MAX(g.sort_order)", "max")
      .where("g.deleted = :deleted", { deleted: false })
      .getRawOne<{ max: number | null }>();
    const sortOrder = input.sortOrder ?? (maxSort?.max ?? 0) + 1;
    const code = `custom_${now}`;
    return this.gradeRepository.save(
      this.gradeRepository.create({
        code,
        name: input.name.trim(),
        category: input.category as AuditFindingGradeCategory,
        colour: input.colour,
        sortOrder,
        isDefault: false,
        createdAt: now,
        updatedAt: now,
        deleted: false,
      }),
    );
  }

  async update(
    id: string,
    input: { name?: string; colour?: string; sortOrder?: number },
  ): Promise<AuditFindingGrade> {
    const grade = await this.getById(id);
    if (input.name !== undefined) grade.name = input.name.trim();
    if (input.colour !== undefined) grade.colour = input.colour;
    if (input.sortOrder !== undefined) grade.sortOrder = input.sortOrder;
    grade.updatedAt = Date.now();
    return this.gradeRepository.save(grade);
  }

  async remove(id: string): Promise<void> {
    const grade = await this.getById(id);
    if (grade.isDefault) {
      throw new BadRequestException(auditHttpError("AUDIT_089"));
    }
    const activeInCategory = await this.gradeRepository.count({
      where: { category: grade.category, deleted: false },
    });
    if (activeInCategory <= 1) {
      throw new BadRequestException(auditHttpError("AUDIT_090"));
    }
    grade.deleted = true;
    grade.updatedAt = Date.now();
    await this.gradeRepository.save(grade);
  }

  async assertSeededGradeNotDeleted(code: string): Promise<void> {
    const grade = await this.gradeRepository.findOne({ where: { code } });
    if (grade?.isDefault && grade.deleted) {
      throw new BadRequestException(auditHttpError("AUDIT_089"));
    }
  }
}