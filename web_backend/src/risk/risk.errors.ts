import { catalogHttpError } from '../common/errors/catalog-http-error';

/** Catalogued risk API errors (HTTP body: { key, message, params? }). Matches dashboard `errors.risk.*`. */
export const RISK_ERROR_MAP = {
  RISK_001: { message: 'Risk setting not found' },
  RISK_002: { message: 'Risk setting already exists' },
  RISK_003: {
    message: 'Risk setting is in use by risk assessments and cannot be updated',
  },
  RISK_004: { message: 'Risk setting name is already in use' },
  RISK_005: {
    message: 'Risk setting is in use by risk assessments and cannot be deleted',
  },
  RISK_006: {
    message: 'Risk setting is in use by risks and cannot be deleted',
  },
  RISK_007: { message: 'Risk factor already exists' },
  RISK_008: { message: 'Risk factor not found' },
  RISK_009: {
    message: 'This factor scale is used by a risk matrix and cannot be removed',
  },
  RISK_010: { message: 'Risk factor is in use and cannot be deleted' },
  RISK_011: { message: 'Risk range already exists' },
  RISK_012: { message: 'Risk range not found' },
  RISK_013: {
    message:
      'Risk range is in use and cannot be deleted. Please remove it from the risk setting first.',
  },
  RISK_014: { message: 'Activity already exists' },
  RISK_015: { message: 'Activity not found' },
  RISK_016: { message: 'Activity is in use and cannot be deleted' },
  RISK_017: { message: 'Risk assessment already exists' },
  RISK_018: { message: 'Risk assessment not found' },
  RISK_019: { message: 'Risk assessment name already exists' },
  RISK_020: {
    message: 'A risk with this name already exists in this assessment',
  },
  RISK_021: { message: 'Risk not found' },
  RISK_022: { message: 'Action item not found' },
  RISK_023: { message: 'Risk type already exists' },
  RISK_024: { message: 'Failed to create risk type' },
  RISK_025: { message: 'Risk type not found' },
  RISK_026: { message: 'Failed to update risk type' },
  RISK_027: { message: 'Failed to delete risk type' },
  RISK_028: { message: 'Risk type is in use and cannot be deleted' },
  RISK_029: { message: 'Failed to find all risk types' },
  RISK_030: { message: 'Failed to find one risk type' },
  RISK_031: { message: 'Universal control not found' },
  RISK_032: { message: 'Universal control already linked to this risk' },
  RISK_033: { message: 'Risk universal control link not found' },
  RISK_034: { message: 'Process not found' },
  RISK_035: { message: 'You do not have access to this team' },
  RISK_036: { message: 'Risk is monitored; scores cannot be changed until reopened' },
  RISK_037: { message: 'Score must include exactly one scale per matrix factor' },
  RISK_038: { message: 'Scale is not part of this risk matrix' },
  RISK_039: { message: 'Score selection includes more than one scale for the same factor' },
  RISK_040: { message: 'Risk control not found' },
  RISK_041: { message: 'Invalid hierarchy of controls level' },
  RISK_042: { message: 'Exposed group value is not allowed' },
  RISK_043: { message: 'At least one exposed group is required' },
  RISK_044: { message: 'Exposed count must be a non-negative integer' },
  RISK_045: { message: 'Invalid activity type' },
  RISK_046: { message: 'Site area does not belong to the assessment site' },
  RISK_047: { message: 'Hazard is not linked to this assessment' },
  RISK_048: { message: 'Hazard not found or not accessible' },
  RISK_049: { message: 'Job role not found' },
  RISK_050: { message: 'Legal requirement not found or not accessible' },
  RISK_051: { message: 'Assessment participant user not found' },
  RISK_052: { message: 'Site is required on the risk assessment' },
  RISK_053: { message: 'Invalid risk score stage' },
  RISK_054: { message: 'Risk control description is required' },
  RISK_055: { message: 'Site area is not part of the assessment site' },
  RISK_056: { message: 'Hazard must belong to an accessible team' },
  RISK_057: { message: 'Risk assessment site is required before saving' },
  RISK_058: { message: 'Duplicate job role in exposure list' },
  RISK_059: { message: 'Duplicate legal requirement in link list' },
} as const;

export type RiskErrorCode = keyof typeof RISK_ERROR_MAP;

export function riskHttpError(
  code: RiskErrorCode,
  options?: { cause?: unknown; message?: string; params?: Record<string, string> },
) {
  return catalogHttpError(RISK_ERROR_MAP, code, options);
}
