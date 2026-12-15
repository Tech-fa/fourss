import { SetMetadata } from '@nestjs/common';
import { AiFeatureKey } from './ai-features';

export const AI_FEATURE_METADATA = 'ai:feature';

export const AiFeature = (feature: AiFeatureKey) =>
  SetMetadata(AI_FEATURE_METADATA, feature);