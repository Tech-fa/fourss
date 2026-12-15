import { Module } from '@nestjs/common'
import { AiModule } from '../ai/ai.module'
import { AgentHelperController } from './agent-helper.controller'

export { AUDIT_PROGRAM_GUIDE } from './audit-program'
export { NON_CONFORMITY_GUIDE } from './non-conformity'

@Module({
    imports: [AiModule],
    controllers: [AgentHelperController]
})
export class AgentHelperModule {}
