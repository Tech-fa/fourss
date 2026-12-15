import { Global, Module } from '@nestjs/common';
import { InboxSourceRegistry } from './inbox-source.registry';

@Global()
@Module({
  providers: [InboxSourceRegistry],
  exports: [InboxSourceRegistry],
})
export class InboxModule {}