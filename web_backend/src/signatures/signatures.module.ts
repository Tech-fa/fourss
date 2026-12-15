import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ImmediateAction } from '../common/immediate-action.entity';
import { DocumentVersion } from '../document/document-version.entity';
import { PermissionModule } from '../permissions/permission.module';
import { User } from '../user/user.entity';
import { SignatureImmutabilitySubscriber } from './signature-immutability.subscriber';
import { Signature } from './signature.entity';
import { SignatureService } from './signature.service';
import { SignaturesController } from './signatures.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Signature,
      User,
      DocumentVersion,
      ImmediateAction,
    ]),
    PermissionModule,
  ],
  controllers: [SignaturesController],
  providers: [SignatureService, SignatureImmutabilitySubscriber],
  exports: [SignatureService],
})
export class SignaturesModule {}