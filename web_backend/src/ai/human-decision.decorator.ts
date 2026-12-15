import { SetMetadata } from '@nestjs/common';

export const HUMAN_DECISION_METADATA = 'ai:human_decision';

export const HumanDecision = () => SetMetadata(HUMAN_DECISION_METADATA, true);