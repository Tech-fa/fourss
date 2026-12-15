import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ImmediateAction } from '../immediate-action.entity';
import { ImmediateActionEvidence } from '../evidence.entity';
import { ImmediateActionComment } from '../immediate-action-comment.entity';
import { ImmediateActionCommonService } from '../immediate-action-common.service';
import { CommonModule } from '../common.module';
import { PermissionModule } from '../../permissions/permission.module';
import { SignaturesModule } from '../../signatures/signatures.module';
import { ActionParentRegistry } from './action-parent.registry';
import { ActionService } from './action.service';
import { ActionController } from './action.controller';
import { ActionChangeRequest } from './action-change-request.entity';
import { ActionChangeRequestService } from './action-change-request.service';
import { User } from '../../user/user.entity';

@Global()
@Module({
  imports: [
    TypeOrmModule.forFeature([
      ImmediateAction,
      ImmediateActionEvidence,
      ImmediateActionComment,
      ActionChangeRequest,
      User,
    ]),
    CommonModule,
    PermissionModule,
    SignaturesModule,
  ],
  controllers: [ActionController],
  providers: [
    ActionParentRegistry,
    ActionService,
    ImmediateActionCommonService,
    ActionChangeRequestService,
  ],
  exports: [
    ActionParentRegistry,
    ActionService,
    ImmediateActionCommonService,
    ActionChangeRequestService,
  ],
})
export class ActionsModule {}