export function aiFeaturesEnvLocked(): boolean {
  return process.env.AI_FEATURES_ENABLED === 'false';
}