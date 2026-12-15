export enum AiFeatureKey {
  AGENT_HELPER = 'agent_helper',
  DOCUMENT_TEXT = 'document_text',
  CLAUSE_SUGGESTIONS = 'clause_suggestions',
  READINESS_SCAN = 'readiness_scan',
}

export const ALL_AI_FEATURE_KEYS: AiFeatureKey[] = [
  AiFeatureKey.AGENT_HELPER,
  AiFeatureKey.DOCUMENT_TEXT,
  AiFeatureKey.CLAUSE_SUGGESTIONS,
  AiFeatureKey.READINESS_SCAN,
];

export function isAiFeatureKey(value: string): value is AiFeatureKey {
  return (ALL_AI_FEATURE_KEYS as string[]).includes(value);
}