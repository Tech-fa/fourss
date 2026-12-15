import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Document } from '../../document/document.entity';
import { DocumentVersion } from '../../document/document-version.entity';
import { DocumentContributor } from '../../document/document-contributor.entity';
import { DocumentActionType } from '../../document/document-action.entity';
import { DocumentStatus } from '../../document/document.enums';
import type { InboxItem, InboxSourceContext } from '../inbox-source.registry';
import {
  clipInboxTitle,
  documentDueDate,
  INBOX_ITEM_LIMIT,
} from '../inbox.util';
import {
  addCalendarDays,
  DEFAULT_TIME_ZONE,
  startOfLocalDay,
} from '../../util/deadline';
import { SitesService } from '../../sites/sites.service';

const REVIEW_DUE_SOON_DAYS = 30;

@Injectable()
export class DocumentReviewInboxSource {
  constructor(
    @InjectRepository(DocumentVersion)
    private readonly versions: Repository<DocumentVersion>,
    @InjectRepository(Document)
    private readonly documents: Repository<Document>,
    private readonly sitesService: SitesService,
  ) {}

  async itemsFor(userId: string, ctx: InboxSourceContext): Promise<InboxItem[]> {
    const [workflow, periodic] = await Promise.all([
      this.itemsForApprovalWorkflow(userId),
      this.itemsForPeriodicReview(userId, ctx.now),
    ]);
    return [...workflow, ...periodic];
  }

  private async itemsForApprovalWorkflow(
    userId: string,
  ): Promise<InboxItem[]> {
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
        dueDate: documentDueDate(doc.approvalDueDate, doc.nextReviewDate),
        status: version.status,
        createdAt: version.createdAt ?? null,
      };
    });
  }

  private async itemsForPeriodicReview(
    userId: string,
    now: number,
  ): Promise<InboxItem[]> {
    const docs = await this.documents
      .createQueryBuilder('document')
      .innerJoin(
        'document.versions',
        'version',
        'version.version_number = document.current_version',
      )
      .where('document.deleted = :deleted', { deleted: false })
      .andWhere('document.owner_id = :ownerId', { ownerId: userId })
      .andWhere('document.next_review_date IS NOT NULL')
      .andWhere('version.status = :published', {
        published: DocumentStatus.PUBLISHED,
      })
      .getMany();

    const items: InboxItem[] = [];
    for (const doc of docs) {
      const tz = doc.siteId
        ? await this.sitesService.timeZoneOf(doc.siteId)
        : DEFAULT_TIME_ZONE;
      const dueSoonEnd = addCalendarDays(
        startOfLocalDay(now, tz),
        REVIEW_DUE_SOON_DAYS,
        tz,
      );
      const reviewAt = doc.nextReviewDate!;
      if (reviewAt > dueSoonEnd) {
        continue;
      }
      items.push({
        type: 'document_review',
        id: doc.id,
        title: clipInboxTitle(doc.title),
        context: doc.documentCode,
        route: `/plan/documents/${doc.id}`,
        dueDate: reviewAt,
        status:
          reviewAt < startOfLocalDay(now, tz) ? 'overdue' : 'due_soon',
        createdAt: doc.updatedAt ?? null,
      });
    }
    return items;
  }
}