import { SetMetadata } from '@nestjs/common';
import { AiFeatureKey } from './ai-features';

export const AI_FEATURE_METADATA = 'ai:feature';

export type AiFeatureMetadata = AiFeatureKey | AiFeatureKey[];

export const AiFeature = (feature: AiFeatureMetadata) =>
  SetMetadata(AI_FEATURE_METADATA, feature);