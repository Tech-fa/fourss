import { catalogHttpError } from '../errors/catalog-http-error';

export const ACTION_CHANGE_REQUEST_ERROR_MAP = {
  ACTION_CR_001: {
    message: 'Only the action owner may request a change',
  },
  ACTION_CR_002: {
    message: 'A reason of at least 10 characters is required',
  },
  ACTION_CR_003: {
    message: 'The proposed due date must be on or after today',
  },
  ACTION_CR_004: {
    message: 'The proposed due date is after the latest allowed date',
  },
  ACTION_CR_005: {
    message: 'The proposed owner cannot be the current owner or verifier',
  },
  ACTION_CR_006: {
    message: 'A pending request of this type already exists for this action',
  },
  ACTION_CR_007: {
    message: 'Verified actions cannot have change requests',
  },
  ACTION_CR_008: {
    message: 'Only the verifier or creator may decide this request',
  },
  ACTION_CR_009: {
    message: 'The requester cannot decide their own request',
  },
  ACTION_CR_010: {
    message: 'The proposed owner must be an active user with access to this action',
  },
  ACTION_CR_011: {
    message: 'Change request not found',
  },
  ACTION_CR_012: {
    message: 'Only pending requests can be decided or cancelled',
  },
  ACTION_CR_013: {
    message: 'Only the requester may cancel a pending request',
  },
  ACTION_CR_014: {
    message: 'Invalid request type or missing proposed value',
  },
  ACTION_CR_015: {
    message: 'Action not found',
  },
} as const;

export function actionChangeRequestHttpError(
  code: keyof typeof ACTION_CHANGE_REQUEST_ERROR_MAP,
  options?: { params?: Record<string, string> },
) {
  return catalogHttpError(ACTION_CHANGE_REQUEST_ERROR_MAP, code, options);
}