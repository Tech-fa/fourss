import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { SignatureMeaning, SignatureMethod } from './signature.entity';

export class ListSignaturesQueryDto {
  @ApiProperty({ description: 'Registered record type key.', example: 'document_version' })
  @IsString()
  @IsNotEmpty()
  recordType: string;

  @ApiProperty({ description: 'Record identifier.', example: '42' })
  @IsString()
  @IsNotEmpty()
  recordId: string;
}

export class CreateSignatureDto {
  @ApiProperty({ example: 'document_version' })
  @IsString()
  @IsNotEmpty()
  recordType: string;

  @ApiProperty({ example: '42' })
  @IsString()
  @IsNotEmpty()
  recordId: string;

  @ApiProperty({ enum: SignatureMeaning })
  @IsEnum(SignatureMeaning)
  meaning: SignatureMeaning;

  @ApiProperty({ enum: [SignatureMethod.TYPED, SignatureMethod.DRAWN] })
  @IsEnum(SignatureMethod)
  method: SignatureMethod.TYPED | SignatureMethod.DRAWN;

  @ApiPropertyOptional({ example: 'Jordan Lee' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  typedName?: string;

  @ApiPropertyOptional({
    description: 'PNG data URL of the drawn signature.',
  })
  @IsOptional()
  @IsString()
  imageData?: string;

  /** Ignored: server sets version and time. */
  @ApiPropertyOptional()
  @IsOptional()
  recordVersion?: string;

  @ApiPropertyOptional()
  @IsOptional()
  signedAt?: number;
}

export class SignatureResponseDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  recordType: string;

  @ApiProperty()
  recordId: string;

  @ApiProperty()
  recordVersion: string;

  @ApiProperty()
  signerId: string;

  @ApiProperty()
  signerName: string;

  @ApiProperty({ description: 'Unix time in milliseconds.' })
  signedAt: number;

  @ApiProperty({ enum: SignatureMeaning })
  meaning: SignatureMeaning;

  @ApiProperty({ enum: SignatureMethod })
  method: SignatureMethod;

  @ApiPropertyOptional()
  typedName?: string | null;

  @ApiPropertyOptional()
  imageData?: string | null;

  @ApiPropertyOptional()
  contentHash?: string | null;
}