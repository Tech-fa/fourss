import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InboxItem, InboxSourceRegistry } from '../inbox/inbox-source.registry';
import { addCalendarDays, DEFAULT_TIME_ZONE, startOfLocalDay } from '../util/deadline';
import { DocumentStatus } from './document.enums';
import { Document } from './document.entity';
import { SitesService } from '../sites/sites.service';

const REVIEW_DUE_SOON_DAYS = 30;

@Injectable()
export class DocumentReviewInboxRegistration implements OnModuleInit {
  constructor(
    private readonly registry: InboxSourceRegistry,
    @InjectRepository(Document)
    private readonly documentRepository: Repository<Document>,
    private readonly sitesService: SitesService,
  ) {}

  onModuleInit(): void {
    this.registry.register({
      type: 'document_review',
      labelKey: 'inbox.sources.document_review',
      kind: 'review',
      itemsFor: async (userId, ctx) => {
        const now = ctx.now;
        const docs = await this.documentRepository
          .createQueryBuilder('document')
          .innerJoinAndSelect(
            'document.versions',
            'version',
            'version.version_number = document.current_version',
          )
          .leftJoinAndSelect('document.owner', 'owner')
          .where('document.deleted = :deleted', { deleted: false })
          .andWhere('document.owner_id = :ownerId', { ownerId: userId })
          .andWhere('document.next_review_date IS NOT NULL')
          .andWhere('version.status = :published', {
            published: DocumentStatus.PUBLISHED,
          })
          .getMany();

        const items: InboxItem[] = [];
        for (const doc of docs) {
          const tz = await this.sitesService.timeZoneOf(doc.siteId);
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
            title: doc.title,
            context: doc.documentCode,
            route: `/plan/documents/${doc.id}`,
            dueDate: reviewAt,
            status: reviewAt < startOfLocalDay(now, tz) ? 'overdue' : 'due_soon',
            createdAt: doc.updatedAt ?? null,
          });
        }
        return items;
      },
    });
  }
}