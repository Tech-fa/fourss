import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';
import type { CertificateStatus } from './certificate-status';
import {
  ContractorCorStatus,
  ContractorPrequalificationResult,
  ContractorStatus,
} from './entities/contractor.entity';

export class UserRefDto {
  @ApiProperty()
  id: string;

  @ApiPropertyOptional()
  fname?: string;

  @ApiPropertyOptional()
  lname?: string;
}

export class SiteRefDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;
}

export class ContractorContactResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiPropertyOptional({ nullable: true })
  role: string | null;

  @ApiPropertyOptional({ nullable: true })
  email: string | null;

  @ApiPropertyOptional({ nullable: true })
  phone: string | null;

  @ApiProperty()
  isPrimary: boolean;

  @ApiProperty()
  createdAt: number;

  @ApiProperty()
  updatedAt: number;
}

export class ContractorResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiPropertyOptional({ nullable: true })
  legalName: string | null;

  @ApiPropertyOptional({ nullable: true })
  trade: string | null;

  @ApiPropertyOptional({ nullable: true })
  wsibAccountNumber: string | null;

  @ApiPropertyOptional({ nullable: true })
  wsibClearanceNumber: string | null;

  @ApiPropertyOptional({ nullable: true })
  wsibClearanceValidFrom: number | null;

  @ApiPropertyOptional({ nullable: true })
  wsibClearanceExpiresOn: number | null;

  @ApiPropertyOptional({ nullable: true })
  wsibClearanceFileId: string | null;

  @ApiProperty({ enum: ['valid', 'expiring', 'expired', 'missing'] })
  wsibCertificateStatus: CertificateStatus;

  @ApiPropertyOptional({ nullable: true })
  insurer: string | null;

  @ApiPropertyOptional({ nullable: true })
  insurancePolicyNumber: string | null;

  @ApiPropertyOptional({ nullable: true })
  insuranceLiabilityAmount: string | null;

  @ApiPropertyOptional({ nullable: true })
  insuranceExpiresOn: number | null;

  @ApiPropertyOptional({ nullable: true })
  insuranceFileId: string | null;

  @ApiProperty({ enum: ['valid', 'expiring', 'expired', 'missing'] })
  insuranceCertificateStatus: CertificateStatus;

  @ApiProperty({ enum: ContractorCorStatus })
  corStatus: ContractorCorStatus;

  @ApiPropertyOptional({ nullable: true })
  corCertificateNumber: string | null;

  @ApiPropertyOptional({ nullable: true })
  corExpiresOn: number | null;

  @ApiPropertyOptional({ nullable: true })
  corFileId: string | null;

  @ApiProperty({ enum: ['valid', 'expiring', 'expired', 'missing'] })
  corCertificateStatus: CertificateStatus;

  @ApiProperty({ enum: ContractorPrequalificationResult })
  prequalificationResult: ContractorPrequalificationResult;

  @ApiPropertyOptional({ nullable: true })
  prequalifiedOn: number | null;

  @ApiPropertyOptional({ nullable: true })
  prequalificationNotes: string | null;

  @ApiProperty()
  ownerId: string;

  @ApiPropertyOptional({ type: UserRefDto })
  owner?: UserRefDto;

  @ApiProperty({ enum: ContractorStatus })
  status: ContractorStatus;

  @ApiProperty()
  createdById: string;

  @ApiProperty()
  createdAt: number;

  @ApiProperty()
  updatedAt: number;

  @ApiPropertyOptional({ type: ContractorContactResponseDto, isArray: true })
  contacts?: ContractorContactResponseDto[];

  @ApiPropertyOptional({ type: SiteRefDto, isArray: true })
  sites?: SiteRefDto[];

  @ApiPropertyOptional({ type: ContractorContactResponseDto, nullable: true })
  primaryContact?: ContractorContactResponseDto | null;
}

export class ContractorListQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  siteId?: string;

  @ApiPropertyOptional({ enum: ContractorPrequalificationResult })
  @IsOptional()
  @IsEnum(ContractorPrequalificationResult)
  prequalificationResult?: ContractorPrequalificationResult;

  @ApiPropertyOptional({ enum: ['valid', 'expiring', 'expired', 'missing'] })
  @IsOptional()
  @IsString()
  certificateStatus?: CertificateStatus;

  @ApiPropertyOptional({ enum: ContractorStatus })
  @IsOptional()
  @IsEnum(ContractorStatus)
  status?: ContractorStatus;
}

export class CreateContractorDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  legalName?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  trade?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  wsibAccountNumber?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  wsibClearanceNumber?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  wsibClearanceValidFrom?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  wsibClearanceExpiresOn?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  insurer?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  insurancePolicyNumber?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  insuranceLiabilityAmount?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  insuranceExpiresOn?: number | null;

  @ApiPropertyOptional({ enum: ContractorCorStatus })
  @IsOptional()
  @IsEnum(ContractorCorStatus)
  corStatus?: ContractorCorStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  corCertificateNumber?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  corExpiresOn?: number | null;

  @ApiPropertyOptional({ enum: ContractorPrequalificationResult })
  @IsOptional()
  @IsEnum(ContractorPrequalificationResult)
  prequalificationResult?: ContractorPrequalificationResult;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  prequalifiedOn?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  prequalificationNotes?: string | null;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  ownerId: string;

  @ApiPropertyOptional({ enum: ContractorStatus })
  @IsOptional()
  @IsEnum(ContractorStatus)
  status?: ContractorStatus;
}

export class UpdateContractorDto extends CreateContractorDto {}

export class CreateContractorContactDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  role?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  email?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  phone?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;
}

export class UpdateContractorContactDto extends CreateContractorContactDto {}

export class SetContractorSitesDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @IsUUID('4', { each: true })
  siteIds: string[];
}

export class CertificateKindParam {
  @ApiProperty({ enum: ['wsib', 'insurance', 'cor'] })
  @IsString()
  kind: 'wsib' | 'insurance' | 'cor';
}