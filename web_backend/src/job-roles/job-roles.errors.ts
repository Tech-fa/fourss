import { catalogHttpError } from '../common/errors/catalog-http-error';

export const JOB_ROLE_ERROR_MAP = {
  JOB_ROLE_001: { message: 'Job role not found' },
  JOB_ROLE_002: { message: 'Duplicate job role name' },
  JOB_ROLE_003: {
    message: 'Job role cannot be deleted while assigned to a person',
  },
} as const;

export type JobRoleErrorCode = keyof typeof JOB_ROLE_ERROR_MAP;

export function jobRoleHttpError(
  code: JobRoleErrorCode,
  options?: {
    cause?: unknown;
    message?: string;
    params?: Record<string, string>;
  },
) {
  return catalogHttpError(JOB_ROLE_ERROR_MAP, code, options);
}