import { HttpException, HttpStatus } from '@nestjs/common';

export const BINDER_001 = 'BINDER_001';
export const BINDER_002 = 'BINDER_002';
export const BINDER_003 = 'BINDER_003';
export const BINDER_004 = 'BINDER_004';
export const BINDER_005 = 'BINDER_005';
export const BINDER_006 = 'BINDER_006';

export function binderException(
  code: string,
  message: string,
  status = HttpStatus.BAD_REQUEST,
): HttpException {
  return new HttpException({ code, message }, status);
}

export function binderNotFound(clauseId: string): HttpException {
  return binderException(
    BINDER_001,
    `Clause ${clauseId} was not found.`,
    HttpStatus.NOT_FOUND,
  );
}

export function binderWrongVersion(clauseId: string): HttpException {
  return binderException(
    BINDER_002,
    `Clause ${clauseId} does not belong to the requested standard version.`,
    HttpStatus.BAD_REQUEST,
  );
}

export function binderInvalidOwner(userId: string): HttpException {
  return binderException(
    BINDER_003,
    `User ${userId} cannot be set as clause owner.`,
    HttpStatus.BAD_REQUEST,
  );
}

export function binderCandidateNotFound(linkId: string): HttpException {
  return binderException(
    BINDER_004,
    `Candidate link ${linkId} was not found for this clause.`,
    HttpStatus.NOT_FOUND,
  );
}

export function binderStaleMonthsInvalid(): HttpException {
  return binderException(
    BINDER_005,
    'stale_months must be between 1 and 60.',
    HttpStatus.BAD_REQUEST,
  );
}

export function binderVersionNotFound(versionId: string): HttpException {
  return binderException(
    BINDER_006,
    `Standard version ${versionId} was not found.`,
    HttpStatus.NOT_FOUND,
  );
}