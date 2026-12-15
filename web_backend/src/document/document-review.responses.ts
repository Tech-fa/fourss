import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DocumentReviewOutcome } from './document-review.entity';
import { OhsaPolicyKind } from './document-ohsa-policy.enum';

export class ReviewReportQueryDto {
  @ApiPropertyOptional()
  siteId?: string;

  @ApiPropertyOptional()
  ownerId?: string;

  @ApiPropertyOptional({ type: Number })
  teamId?: number;

  @ApiPropertyOptional({ type: Boolean })
  ohsaOnly?: boolean;
}

export class CreateDocumentReviewBodyDto {
  @ApiProperty({ enum: DocumentReviewOutcome })
  outcome: DocumentReviewOutcome;

  @ApiProperty()
  comment: string;

  @ApiPropertyOptional()
  reason?: string;
}

export class DocumentReviewRecordResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ enum: DocumentReviewOutcome })
  outcome: DocumentReviewOutcome;

  @ApiProperty()
  reviewedAt: number;

  @ApiProperty()
  comment: string;
}

export class DocumentReviewListResponseDto {
  @ApiProperty({ type: [DocumentReviewRecordResponseDto] })
  items: DocumentReviewRecordResponseDto[];
}

export class ReviewReportGroupDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  count: number;
}

export class ReviewReportBucketDto {
  @ApiProperty({ type: [ReviewReportGroupDto] })
  byOwner: ReviewReportGroupDto[];

  @ApiProperty({ type: [ReviewReportGroupDto] })
  bySite: ReviewReportGroupDto[];
}

export class ReviewReportResponseDto {
  @ApiProperty({ type: ReviewReportBucketDto })
  overdue: ReviewReportBucketDto;

  @ApiProperty({ type: ReviewReportBucketDto })
  days0to30: ReviewReportBucketDto;

  @ApiProperty({ type: ReviewReportBucketDto })
  days31to60: ReviewReportBucketDto;

  @ApiProperty({ type: ReviewReportBucketDto })
  days61to90: ReviewReportBucketDto;

  @ApiProperty({ type: ReviewReportBucketDto })
  days91to180: ReviewReportBucketDto;
}

export class OhsaPolicyEntryDto {
  @ApiProperty({ enum: OhsaPolicyKind })
  kind: OhsaPolicyKind;

  @ApiPropertyOptional()
  document: { id: string; code: string; title: string } | null;

  @ApiProperty()
  state: string;

  @ApiPropertyOptional()
  lastReviewedAt: number | null;

  @ApiPropertyOptional()
  nextReviewDate: number | null;
}

export class OhsaPoliciesResponseDto {
  @ApiProperty({ type: [OhsaPolicyEntryDto] })
  policies: OhsaPolicyEntryDto[];
}