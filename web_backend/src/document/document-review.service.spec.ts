import {
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { DocumentStatus } from './document.enums';
import { ChangeRequestStatus } from './change-request.entity';
import {
  DocumentReviewOutcome,
} from './document-review.entity';
import { DocumentReviewService } from './document-review.service';
import { OhsaPolicyKind } from './document-ohsa-policy.enum';
import { fromLocalDate } from '../util/deadline';

const toronto = 'America/Toronto';

function buildService(overrides: Partial<{
  document: Record<string, unknown>;
  version: Record<string, unknown>;
  saveDocument: jest.Mock;
  saveReview: jest.Mock;
  reviews: unknown[];
  changeRequest: Record<string, unknown> | null;
  createChangeRequest: jest.Mock;
  hasPermissions: jest.Mock;
  usersWithAccess: jest.Mock;
  readableTeamIds: number[];
}> = {}) {
  const document = {
    id: 'doc-1',
    title: 'Policy',
    documentCode: 'POL-1',
    team: { id: 1 },
    ownerId: 'user-owner',
    siteId: null,
    reviewFrequencyMonths: 12,
    nextReviewDate: fromLocalDate('2027-03-01', toronto),
    lastReviewedAt: null,
    deleted: false,
    currentVersion: 1,
    versions: [
      {
        id: 10,
        versionNumber: 1,
        status: DocumentStatus.PUBLISHED,
        publishedAt: fromLocalDate('2026-03-01', toronto),
      },
    ],
    changeRequestDocuments: [],
    ...overrides.document,
  };
  const version = document.versions![0];

  const documentRepository = {
    findOne: jest.fn(async (opts: { where: { id?: string; ohsaPolicy?: string } }) => {
      if (opts.where.ohsaPolicy) {
        return opts.where.ohsaPolicy === document.ohsaPolicy ? document : null;
      }
      if (opts.where.id === document.id) return document;
      return null;
    }),
    save: overrides.saveDocument ?? jest.fn(async (d) => d),
    createQueryBuilder: jest.fn(() => {
      const chain = {
        innerJoinAndSelect: jest.fn().mockReturnThis(),
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn(async () => overrides.reportDocs ?? [document]),
      };
      return chain;
    }),
  };

  const reviewRepository = {
    findOne: jest.fn(async () => overrides.reviews?.[0] ?? null),
    find: jest.fn(async () => overrides.reviews ?? []),
    create: jest.fn((row) => row),
    save: overrides.saveReview ?? jest.fn(async (row) => ({ ...row, id: 'rev-1' })),
  };

  const changeRequestRepository = {
    findOne: jest.fn(async () => overrides.changeRequest ?? null),
  };

  const versionRepository = {
    save: jest.fn(async (v) => v),
    findOne: jest.fn(async () => version),
  };

  const documentService = {
    createChangeRequest:
      overrides.createChangeRequest ??
      jest.fn(async () => ({ id: 99 })),
  };

  const permissionService = {
    hasPermissions:
      overrides.hasPermissions ??
      jest.fn(async () => ({ hasPermission: false, teamIds: [1] })),
    usersWithAccess:
      overrides.usersWithAccess ??
      jest.fn(async () => [{ id: 'reader' }]),
  };

  const sitesService = {
    timeZoneOf: jest.fn(async () => toronto),
    assertSiteLink: jest.fn(),
  };

  const service = new DocumentReviewService(
    documentRepository as never,
    versionRepository as never,
    reviewRepository as never,
    changeRequestRepository as never,
    documentService as never,
    permissionService as never,
    sitesService as never,
  );

  return {
    service,
    document,
    version,
    documentRepository,
    reviewRepository,
    documentService,
    permissionService,
  };
}

describe('DocumentReviewService.createReview', () => {
  const user = {
    id: 'user-owner',
    username: 'owner',
    teamIds: [1],
  } as never;

  it('records no_change review and moves next review date (AC-4)', async () => {
    const reviewedAt = fromLocalDate('2027-02-10', toronto, 14);
    jest.spyOn(Date, 'now').mockReturnValue(reviewedAt);
    const { service, document } = buildService();
    const beforeReview = document.nextReviewDate;

    const row = await service.createReview(
      document.id,
      { outcome: DocumentReviewOutcome.NO_CHANGE, comment: 'Still current' },
      user,
    );

    expect(row.comment).toBe('Still current');
    expect(row.documentVersionId).toBe(10);
    expect(row.nextReviewBefore).toBe(beforeReview);
    expect(document.lastReviewedAt).toBe(reviewedAt);
    expect(document.versions![0].status).toBe(DocumentStatus.PUBLISHED);
    jest.spyOn(Date, 'now').mockRestore();
  });

  it('creates change request on revise (AC-5 phase 1)', async () => {
    const createChangeRequest = jest.fn(async () => ({ id: 42 }));
    const { service, document } = buildService({ createChangeRequest });
    const before = document.nextReviewDate;

    const row = await service.createReview(
      document.id,
      {
        outcome: DocumentReviewOutcome.REVISE,
        comment: 'Needs update',
        reason: 'Regulatory change',
      },
      user,
    );

    expect(createChangeRequest).toHaveBeenCalled();
    expect(row.changeRequestId).toBe(42);
    expect(document.nextReviewDate).toBe(before);
  });

  it('refuses when version not published (AC-6)', async () => {
    const { service, document } = buildService({
      document: {
        versions: [{ id: 10, versionNumber: 1, status: DocumentStatus.PENDING }],
      },
    });
    await expect(
      service.createReview(
        document.id,
        { outcome: DocumentReviewOutcome.NO_CHANGE, comment: 'x' },
        user,
      ),
    ).rejects.toMatchObject({ response: { key: 'DOC_130' } });
  });

  it('refuses when active change request exists (AC-6)', async () => {
    const { service, document } = buildService({
      document: {
        changeRequestDocuments: [
          { changeRequest: { status: ChangeRequestStatus.ACTIVE } },
        ],
      },
    });
    await expect(
      service.createReview(
        document.id,
        { outcome: DocumentReviewOutcome.NO_CHANGE, comment: 'x' },
        user,
      ),
    ).rejects.toMatchObject({
      response: { key: 'DOC_131' },
    });
  });

  it('refuses without comment (AC-6)', async () => {
    const { service, document } = buildService();
    await expect(
      service.createReview(
        document.id,
        { outcome: DocumentReviewOutcome.NO_CHANGE, comment: '  ' },
        user,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('refuses unauthorized user (AC-6)', async () => {
    const { service, document } = buildService({
      document: { ownerId: 'other' },
      hasPermissions: jest.fn(async () => ({
        hasPermission: false,
        teamIds: [],
      })),
    });
    await expect(
      service.createReview(
        document.id,
        { outcome: DocumentReviewOutcome.NO_CHANGE, comment: 'ok' },
        { id: 'stranger', username: 'x', teamIds: [] } as never,
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});

describe('DocumentReviewService.getReviewReport', () => {
  it('places documents in disjoint buckets (AC-7)', async () => {
    const today = fromLocalDate('2027-01-01', toronto);
    jest.spyOn(Date, 'now').mockReturnValue(today);

    const mk = (id: string, date: string) => ({
      id,
      title: id,
      documentCode: id,
      team: { id: 1 },
      siteId: null,
      ownerId: 'o1',
      owner: { fname: 'A', lname: 'B' },
      site: null,
      nextReviewDate: fromLocalDate(date, toronto),
      reviewFrequencyMonths: 12,
      deleted: false,
      currentVersion: 1,
      versions: [{ versionNumber: 1, status: DocumentStatus.PUBLISHED }],
    });

    const docs = [
      mk('overdue', '2026-12-27'),
      mk('d0', '2027-01-11'),
      mk('d45', '2027-02-15'),
      mk('d75', '2027-03-17'),
      mk('d150', '2027-05-31'),
      mk('d200', '2027-07-01'),
    ];

    const documentRepository = {
      createQueryBuilder: () => ({
        innerJoinAndSelect: jest.fn().mockReturnThis(),
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn(async () => docs.slice(0, 5)),
      }),
    };

    const reviewRepository = {
      findOne: jest.fn(async () => null),
    };

    const service = new DocumentReviewService(
      documentRepository as never,
      { save: jest.fn(), findOne: jest.fn() } as never,
      reviewRepository as never,
      { findOne: jest.fn() } as never,
      { createChangeRequest: jest.fn() } as never,
      {
        hasPermissions: jest.fn(async () => ({
          hasPermission: true,
          teamIds: [1],
        })),
        usersWithAccess: jest.fn(),
      } as never,
      { timeZoneOf: jest.fn(async () => toronto) } as never,
    );

    const report = await service.getReviewReport(
      { id: 'u', username: 'u', teamIds: [1] } as never,
      {},
    );

    expect(report.overdue.documents).toHaveLength(1);
    expect(report.days0to30.documents).toHaveLength(1);
    expect(report.days31to60.documents).toHaveLength(1);
    expect(report.days61to90.documents).toHaveLength(1);
    expect(report.days91to180.documents).toHaveLength(1);

    jest.spyOn(Date, 'now').mockRestore();
  });
});

describe('DocumentReviewService.ohsaPolicyStatus', () => {
  it('refuses non-annual frequency and duplicate policy flag (AC-8)', async () => {
    const documentRepository = {
      findOne: jest.fn(async () => null),
    };
    const service = new DocumentReviewService(
      documentRepository as never,
      { save: jest.fn(), findOne: jest.fn() } as never,
      { findOne: jest.fn(), find: jest.fn(), create: jest.fn(), save: jest.fn() } as never,
      { findOne: jest.fn() } as never,
      { createChangeRequest: jest.fn() } as never,
      { hasPermissions: jest.fn(), usersWithAccess: jest.fn() } as never,
      { timeZoneOf: jest.fn(async () => toronto) } as never,
    );

    await expect(
      service.assertOhsaPolicyRules(
        { reviewFrequencyMonths: 12 } as never,
        OhsaPolicyKind.WORKPLACE_HARASSMENT_POLICY,
        24,
      ),
    ).rejects.toMatchObject({ response: { key: 'DOC_135' } });

    documentRepository.findOne.mockResolvedValueOnce({
      id: 'existing',
      ohsaPolicy: OhsaPolicyKind.WORKPLACE_HARASSMENT_POLICY,
    });
    await expect(
      service.assertOhsaPolicyRules(
        { reviewFrequencyMonths: 12 } as never,
        OhsaPolicyKind.WORKPLACE_HARASSMENT_POLICY,
        12,
        'new-doc',
      ),
    ).rejects.toMatchObject({ response: { key: 'DOC_134' } });
  });

  it('returns policy states (AC-8)', async () => {
    const { service } = buildService({
      document: {
        ohsaPolicy: OhsaPolicyKind.WORKPLACE_HARASSMENT_POLICY,
        requiresPosting: true,
        nextReviewDate: fromLocalDate('2027-06-01', toronto),
      },
    });

    const status = await service.ohsaPolicyStatus(
      fromLocalDate('2027-01-01', toronto),
    );
    expect(status).toHaveLength(3);
    const harassment = status.find(
      (s) => s.kind === OhsaPolicyKind.WORKPLACE_HARASSMENT_POLICY,
    );
    expect(harassment?.state).toBe('current');
    expect(status.filter((s) => s.state === 'missing')).toHaveLength(2);
  });
});

describe('DocumentReviewService.onVersionPublished', () => {
  it('sets published_at and next review from frequency (AC-3)', async () => {
    const publishedAt = fromLocalDate('2027-04-01', toronto, 10);
    const { service, document, version } = buildService();
    await service.onVersionPublished(document as never, version as never, publishedAt);
    expect(version.publishedAt).toBe(publishedAt);
    expect(document.approvalDate).toBe(publishedAt);
    expect(document.nextReviewDate).toBeGreaterThan(publishedAt);
  });
});