import { Module, OnModuleInit } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InboxController } from './inbox.controller';
import { InboxService } from './inbox.service';
import { InboxSourceRegistry } from './inbox-source.registry';
import { ActionInboxSource } from './sources/action.source';
import { ActionVerificationInboxSource } from './sources/action-verification.source';
import { ActionChangeRequestInboxSource } from './sources/action-change-request.source';
import { CorrectiveActionInboxSource } from './sources/corrective-action.source';
import { DocumentApprovalInboxSource } from './sources/document-approval.source';
import { DocumentReviewInboxSource } from './sources/document-review.source';
import { ImmediateAction } from '../common/immediate-action.entity';
import { ActionChangeRequest } from '../common/actions/action-change-request.entity';
import { NCCorrectiveAction } from '../non-conformities/entities/nc-corrective-action.entity';
import { DocumentVersion } from '../document/document-version.entity';
import { Document } from '../document/document.entity';
import { SitesModule } from '../sites/sites.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ImmediateAction,
      ActionChangeRequest,
      NCCorrectiveAction,
      DocumentVersion,
      Document,
    ]),
    SitesModule,
  ],
  controllers: [InboxController],
  providers: [
    InboxSourceRegistry,
    InboxService,
    ActionInboxSource,
    ActionVerificationInboxSource,
    ActionChangeRequestInboxSource,
    CorrectiveActionInboxSource,
    DocumentApprovalInboxSource,
    DocumentReviewInboxSource,
  ],
  exports: [InboxService, InboxSourceRegistry],
})
export class InboxModule implements OnModuleInit {
  constructor(
    private readonly registry: InboxSourceRegistry,
    private readonly actions: ActionInboxSource,
    private readonly verifications: ActionVerificationInboxSource,
    private readonly changeRequests: ActionChangeRequestInboxSource,
    private readonly corrective: CorrectiveActionInboxSource,
    private readonly docApproval: DocumentApprovalInboxSource,
    private readonly docReview: DocumentReviewInboxSource,
  ) {}

  onModuleInit(): void {
    this.registry.register({
      type: 'action',
      labelKey: 'inbox.sources.action',
      kind: 'action',
      itemsFor: (userId, ctx) => this.actions.itemsFor(userId, ctx),
    });
    this.registry.register({
      type: 'action_verification',
      labelKey: 'inbox.sources.action_verification',
      kind: 'action',
      itemsFor: (userId, ctx) => this.verifications.itemsFor(userId, ctx),
    });
    this.registry.register({
      type: 'action_change_request',
      labelKey: 'inbox.sources.action_change_request',
      kind: 'approval',
      itemsFor: (userId, ctx) => this.changeRequests.itemsFor(userId, ctx),
    });
    this.registry.register({
      type: 'corrective_action',
      labelKey: 'inbox.sources.corrective_action',
      kind: 'action',
      itemsFor: (userId, ctx) => this.corrective.itemsFor(userId, ctx),
    });
    this.registry.register({
      type: 'document_approval',
      labelKey: 'inbox.sources.document_approval',
      kind: 'approval',
      itemsFor: (userId, ctx) => this.docApproval.itemsFor(userId, ctx),
    });
    this.registry.register({
      type: 'document_review',
      labelKey: 'inbox.sources.document_review',
      kind: 'review',
      itemsFor: (userId, ctx) => this.docReview.itemsFor(userId, ctx),
    });
  }
}