import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export type DataResidencyStatus = 'not_required' | 'compliant' | 'not_compliant';

export type ResidencyReasonCode =
  | 'hosting_country'
  | 'storage_location'
  | 'email_full_bodies'
  | 'ai_acknowledgement';

export class DataResidencyStorageDto {
  @ApiProperty({ description: 'Database host from configuration.' })
  databaseHost: string;

  @ApiProperty()
  databaseOnServer: boolean;

  @ApiProperty()
  redisHost: string;

  @ApiProperty()
  redisOnServer: boolean;

  @ApiProperty()
  rabbitHost: string;

  @ApiProperty()
  rabbitOnServer: boolean;

  @ApiProperty()
  fileStorageLocal: boolean;

  @ApiProperty()
  fileStorageDirectory: string;
}

export class DataResidencyEmailFlowDto {
  @ApiProperty({ enum: ['resend', 'smtp'] })
  transport: 'resend' | 'smtp';

  @ApiPropertyOptional({ description: 'ISO country for the mail path, when known.' })
  country: string | null;

  @ApiProperty()
  minimalBodies: boolean;

  @ApiProperty()
  sendsFullBodiesAbroad: boolean;
}

export class DataResidencyIntegrationsFlowDto {
  @ApiProperty()
  enabledWithOutbound: number;

  @ApiProperty({ type: [String] })
  destinationHosts: string[];
}

export class DataResidencyPlaygroundFlowDto {
  @ApiProperty()
  outboundFetchEnabled: boolean;

  @ApiProperty({ type: [String] })
  destinationHosts: string[];
}

export class DataResidencyAiFlowDto {
  @ApiProperty()
  anyFeatureEnabled: boolean;

  @ApiProperty()
  crossBorderAcknowledged: boolean;

  @ApiPropertyOptional()
  crossBorderAcknowledgedBy: string | null;

  @ApiPropertyOptional()
  crossBorderAcknowledgedAt: number | null;
}

export class DataResidencyReportDto {
  @ApiProperty({ enum: ['not_required', 'compliant', 'not_compliant'] })
  status: DataResidencyStatus;

  @ApiProperty()
  required: boolean;

  @ApiPropertyOptional()
  hostingRegion: string | null;

  @ApiPropertyOptional()
  hostingCountry: string | null;

  @ApiProperty({ type: DataResidencyStorageDto })
  storage: DataResidencyStorageDto;

  @ApiProperty({ type: DataResidencyEmailFlowDto })
  email: DataResidencyEmailFlowDto;

  @ApiProperty({ type: DataResidencyIntegrationsFlowDto })
  integrations: DataResidencyIntegrationsFlowDto;

  @ApiProperty({ type: DataResidencyPlaygroundFlowDto })
  playground: DataResidencyPlaygroundFlowDto;

  @ApiProperty({ type: DataResidencyAiFlowDto })
  ai: DataResidencyAiFlowDto;

  @ApiProperty({
    type: [String],
    description: 'Machine-readable reason codes for each failing check.',
  })
  reasons: ResidencyReasonCode[];

  @ApiProperty({
    type: [String],
    description: 'Customer-configured flows that may leave Canada (warnings only).',
  })
  warnings: string[];
}