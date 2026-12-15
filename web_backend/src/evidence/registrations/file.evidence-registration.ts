import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { File } from '../../common/file.entity';
import { DocumentPermission } from '../../permissions/permissions';
import { recordTextFromFields } from '../../ai/record-text';
import { EvidenceRecordRegistry } from '../evidence-record.registry';
import { EVIDENCE_RECORD_FILE } from '../evidence-record-types';

@Injectable()
export class FileEvidenceRegistration implements OnModuleInit {
  constructor(
    private readonly registry: EvidenceRecordRegistry,
    @InjectRepository(File)
    private readonly fileRepository: Repository<File>,
  ) {}

  onModuleInit(): void {
    this.registry.register({
      type: EVIDENCE_RECORD_FILE,
      permissionSubject: DocumentPermission.subject,
      defaultClauses: [],
      title: async (recordId) => {
        const file = await this.fileRepository.findOne({
          where: { id: recordId },
        });
        return file?.fileName ?? null;
      },
      date: async () => null,
      teamOf: async () => null,
      link: (recordId) => `/files/${recordId}`,
      textOf: async (recordId) => {
        const file = await this.fileRepository.findOne({
          where: { id: recordId },
        });
        if (!file) {
          return { title: '', text: '' };
        }
        return recordTextFromFields(file.fileName ?? recordId, [file.fileName]);
      },
      filesOf: async (recordId) => [recordId],
    });
  }
}