import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DocumentVersion } from '../../document/document-version.entity';
import { DocumentContributor } from '../../document/document-contributor.entity';
import { DocumentActionType } from '../../document/document-action.entity';
import { DocumentStatus } from '../../document/document.enums';
import type { InboxItem, InboxSourceContext } from '../inbox-source.registry';
import { clipInboxTitle, documentDueDate, INBOX_ITEM_LIMIT } from '../inbox.util';

@Injectable()
export class DocumentReviewInboxSource {
  constructor(
    @InjectRepository(DocumentVersion)
    private readonly versions: Repository<DocumentVersion>,
  ) {}

  async itemsFor(userId: string, _ctx: InboxSourceContext): Promise<InboxItem[]> {
    const rows = await this.versions
      .createQueryBuilder('version')
      .innerJoinAndSelect('version.document', 'doc')
      .innerJoin(
        DocumentContributor,
        'dc',
        'dc.document_version_id = version.id AND dc.user_id = :userId',
        { userId },
      )
      .leftJoin(
        'dc.actions',
        'done',
        'done.type IN (:...terminal)',
        {
          terminal: [
            DocumentActionType.REVIEWED,
            DocumentActionType.REVIEWED_REJECTED,
          ],
        },
      )
      .where('doc.deleted = false')
      .andWhere('version.versionNumber = doc.currentVersion')
      .andWhere('version.status = :status', {
        status: DocumentStatus.IN_REVIEW,
      })
      .andWhere('done.id IS NULL')
      .andWhere(
        `(
          EXISTS (
            SELECT 1 FROM document_approvers da
            WHERE da.strategy_id = doc.approval_strategy_id
              AND da.user_id = :userId
              AND da.role_type = 'reviewer'
          )
          OR dc.id IS NOT NULL
        )`,
      )
      .orderBy('version.createdAt', 'DESC')
      .take(INBOX_ITEM_LIMIT)
      .getMany();

    return rows.map((version) => {
      const doc = version.document;
      return {
        type: 'document_review',
        id: doc.id,
        title: clipInboxTitle(doc.title),
        context: null,
        route: `/plan/documents/${doc.id}`,
        dueDate: documentDueDate(doc.dueDate, doc.approvalDueDate),
        status: version.status,
        createdAt: version.createdAt ?? null,
      };
    });
  }
}