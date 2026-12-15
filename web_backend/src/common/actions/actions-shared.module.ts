import { Global, Module } from '@nestjs/common';
import { ActionParentRegistry } from './action-parent.registry';

@Global()
@Module({
  providers: [ActionParentRegistry],
  exports: [ActionParentRegistry],
})
export class ActionsSharedModule {}