import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash } from 'crypto';
import { EntityManager, Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { ImmediateAction } from '../common/immediate-action.entity';
import { DocumentVersion } from '../document/document-version.entity';
import { DocumentPermission } from '../permissions/permissions';
import { immediateActionPermission } from '../permissions/permissions';
import { PermissionService } from '../permissions/permission.service';
import { UserRequest } from '../permissions/dto';
import { User } from '../user/user.entity';
import { CreateSignatureDto, SignatureResponseDto } from './dtos';
import {
  Signature,
  SignatureMeaning,
  SignatureMethod,
} from './signature.entity';
import { signatureHttpError } from './signatures.errors';

export const RECORD_TYPE_DOCUMENT_VERSION = 'document_version';
export const RECORD_TYPE_IMMEDIATE_ACTION = 'immediate_action';

const PNG_DATA_URL_PREFIX = 'data:image/png;base64,';
const MAX_DRAWN_BYTES = 200 * 1024;

export type SignInput = {
  recordType: string;
  recordId: string;
  recordVersion: string;
  meaning: SignatureMeaning;
  signerId: string;
  method: SignatureMethod;
  typedName?: string;
  imageData?: string;
  content?: unknown;
  ip?: string;
  userAgent?: string;
};

export type SignatureRecordTypeDef = {
  type: string;
  permissionSubject: string;
  teamOf: (recordId: string) => Promise<number | null>;
  currentVersion: (
    recordId: string,
  ) => Promise<{ version: string; content?: unknown }>;
  meanings: SignatureMeaning[];
  allowDirect: boolean;
};

@Injectable()
export class SignatureService implements OnModuleInit {
  private readonly logger = new Logger(SignatureService.name);
  private readonly recordTypes = new Map<string, SignatureRecordTypeDef>();

  constructor(
    @InjectRepository(Signature)
    private readonly signatureRepository: Repository<Signature>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(DocumentVersion)
    private readonly documentVersionRepository: Repository<DocumentVersion>,
    @InjectRepository(ImmediateAction)
    private readonly immediateActionRepository: Repository<ImmediateAction>,
    private readonly permissionService: PermissionService,
  ) {}

  onModuleInit(): void {
    this.registerRecordType({
      type: RECORD_TYPE_DOCUMENT_VERSION,
      permissionSubject: DocumentPermission.subject,
      teamOf: async (recordId) => {
        const version = await this.documentVersionRepository.findOne({
          where: { id: Number(recordId) },
          relations: ['document', 'document.team'],
        });
        return version?.document?.team?.id ?? null;
      },
      currentVersion: async (recordId) => {
        const version = await this.documentVersionRepository.findOne({
          where: { id: Number(recordId) },
        });
        if (!version) {
          throw new NotFoundException(signatureHttpError('SIGNATURE_010'));
        }
        return { version: String(version.versionNumber) };
      },
      meanings: [
        SignatureMeaning.APPROVED,
        SignatureMeaning.REVIEWED,
        SignatureMeaning.ACKNOWLEDGED,
      ],
      allowDirect: false,
    });

    this.registerRecordType({
      type: RECORD_TYPE_IMMEDIATE_ACTION,
      permissionSubject: immediateActionPermission.subject,
      teamOf: async (recordId) => {
        const action = await this.immediateActionRepository.findOne({
          where: { id: recordId },
          relations: [
            'nc',
            'nc.team',
            'risk',
            'risk.riskAssessment',
            'risk.riskAssessment.team',
          ],
        });
        if (!action) {
          return null;
        }
        if (action.nc?.team?.id != null) {
          return action.nc.team.id;
        }
        if (action.risk?.riskAssessment?.team?.id != null) {
          return action.risk.riskAssessment.team.id;
        }
        return null;
      },
      currentVersion: async (recordId) => {
        const action = await this.immediateActionRepository.findOne({
          where: { id: recordId },
        });
        if (!action) {
          throw new NotFoundException(signatureHttpError('SIGNATURE_010'));
        }
        const stamp = action.updatedAt ?? action.createdAt;
        return { version: `updated:${stamp}` };
      },
      meanings: [SignatureMeaning.VERIFIED],
      allowDirect: false,
    });
  }

  registerRecordType(def: SignatureRecordTypeDef): void {
    this.recordTypes.set(def.type, def);
  }

  hashContent(content: unknown): string {
    const sorted = this.sortKeysDeep(content);
    const canonical = JSON.stringify(sorted);
    return createHash('sha256').update(canonical).digest('hex');
  }

  verifyHash(signature: Signature, content: unknown): boolean {
    if (!signature.contentHash) {
      return false;
    }
    return signature.contentHash === this.hashContent(content);
  }

  private sortKeysDeep(value: unknown): unknown {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
      if (Array.isArray(value)) {
        return value.map((item) => this.sortKeysDeep(item));
      }
      return value;
    }
    const record = value as Record<string, unknown>;
    const keys = Object.keys(record).sort();
    const sorted: Record<string, unknown> = {};
    for (const key of keys) {
      sorted[key] = this.sortKeysDeep(record[key]);
    }
    return sorted;
  }

  private repo(manager?: EntityManager): Repository<Signature> {
    return manager
      ? manager.getRepository(Signature)
      : this.signatureRepository;
  }

  async sign(input: SignInput, manager?: EntityManager): Promise<Signature> {
    const repository = this.repo(manager);
    const existing = await repository.findOne({
      where: {
        recordType: input.recordType,
        recordId: input.recordId,
        recordVersion: input.recordVersion,
        signerId: input.signerId,
        meaning: input.meaning,
      },
    });
    if (existing) {
      return existing;
    }

    const user = await this.userRepository.findOne({
      where: { id: input.signerId },
    });
    if (!user) {
      throw new NotFoundException(signatureHttpError('SIGNATURE_009'));
    }

    if (input.method === SignatureMethod.DRAWN) {
      this.assertValidDrawnImage(input.imageData);
    }
    if (input.method === SignatureMethod.TYPED && !input.typedName?.trim()) {
      throw new BadRequestException(signatureHttpError('SIGNATURE_005'));
    }

    const now = Date.now();
    const signerName = `${user.fname ?? ''} ${user.lname ?? ''}`.trim() || user.email;
    const row = repository.create({
      id: uuidv4(),
      recordType: input.recordType,
      recordId: input.recordId,
      recordVersion: input.recordVersion,
      signer: user,
      signerId: user.id,
      signerName,
      signedAt: now,
      meaning: input.meaning,
      method: input.method,
      typedName: input.typedName?.trim() ?? null,
      imageData: input.imageData ?? null,
      contentHash:
        input.content !== undefined ? this.hashContent(input.content) : null,
      ipAddress: input.ip ?? null,
      userAgent: input.userAgent ?? null,
      createdAt: now,
    });
    return repository.save(row);
  }

  async listFor(
    user: UserRequest,
    recordType: string,
    recordId: string,
  ): Promise<SignatureResponseDto[]> {
    const def = this.recordTypes.get(recordType);
    if (!def) {
      throw new NotFoundException(signatureHttpError('SIGNATURE_006'));
    }
    await this.assertRecordAccess(user, def, recordId, 'read');

    const rows = await this.signatureRepository.find({
      where: { recordType, recordId },
      order: { signedAt: 'ASC' },
    });
    return rows.map((row) => this.toDto(row));
  }

  async createDirect(
    user: UserRequest,
    dto: CreateSignatureDto,
    ip?: string,
    userAgent?: string,
  ): Promise<SignatureResponseDto> {
    const def = this.recordTypes.get(dto.recordType);
    if (!def) {
      throw new NotFoundException(signatureHttpError('SIGNATURE_006'));
    }
    if (!def.allowDirect) {
      throw new BadRequestException(signatureHttpError('SIGNATURE_008'));
    }
    if (!def.meanings.includes(dto.meaning)) {
      throw new BadRequestException(signatureHttpError('SIGNATURE_007'));
    }
    await this.assertRecordAccess(user, def, dto.recordId, 'create');

    const { version, content } = await def.currentVersion(dto.recordId);
    const saved = await this.sign({
      recordType: dto.recordType,
      recordId: dto.recordId,
      recordVersion: version,
      meaning: dto.meaning,
      signerId: user.id,
      method: dto.method,
      typedName: dto.typedName,
      imageData: dto.imageData,
      content,
      ip,
      userAgent,
    });
    return this.toDto(saved);
  }

  private async assertRecordAccess(
    user: UserRequest,
    def: SignatureRecordTypeDef,
    recordId: string,
    signaturesAction: 'read' | 'create',
  ): Promise<void> {
    const teamId = await def.teamOf(recordId);
    if (teamId === null) {
      throw new NotFoundException(signatureHttpError('SIGNATURE_010'));
    }
    const sigPerm = await this.permissionService.hasPermissions(user, 'signatures', [
      signaturesAction,
    ]);
    if (!sigPerm.hasPermission) {
      throw new NotFoundException(signatureHttpError('SIGNATURE_010'));
    }
    const subjectPerm = await this.permissionService.hasPermissions(
      user,
      def.permissionSubject,
      ['read'],
    );
    if (
      !subjectPerm.hasPermission ||
      !subjectPerm.teamIds.includes(teamId)
    ) {
      throw new NotFoundException(signatureHttpError('SIGNATURE_010'));
    }
  }

  private assertValidDrawnImage(imageData?: string): void {
    if (!imageData?.startsWith(PNG_DATA_URL_PREFIX)) {
      throw new BadRequestException(signatureHttpError('SIGNATURE_003'));
    }
    const base64 = imageData.slice(PNG_DATA_URL_PREFIX.length);
    const bytes = Buffer.byteLength(base64, 'base64');
    if (bytes > MAX_DRAWN_BYTES) {
      throw new BadRequestException(signatureHttpError('SIGNATURE_004'));
    }
  }

  private toDto(row: Signature): SignatureResponseDto {
    return {
      id: row.id,
      recordType: row.recordType,
      recordId: row.recordId,
      recordVersion: row.recordVersion,
      signerId: row.signerId,
      signerName: row.signerName,
      signedAt: row.signedAt,
      meaning: row.meaning,
      method: row.method,
      typedName: row.typedName,
      imageData: row.imageData,
      contentHash: row.contentHash,
    };
  }
}