import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { catalogHttpError } from '../common/errors/catalog-http-error';

export const AI_ERROR_MAP = {
  AI_001: { message: 'This AI feature is switched off.' },
  AI_002: { message: 'Send the X-AI-Model header with your model id.' },
  AI_003: {
    message: 'This document is not available for AI or has no indexed text.',
  },
  AI_004: { message: 'The quoted passage was not found in the cited source.' },
  AI_005: { message: 'Decisions must be made by a person, not an agent.' },
  AI_006: {
    message: 'Evidence links with source ai cannot be created manually.',
  },
  AI_007: { message: 'This clause is already linked to the record.' },
  AI_008: { message: 'The clause is not a suggestion candidate.' },
  AI_009: { message: 'This suggestion is no longer pending.' },
} as const;

export type AiErrorCode = keyof typeof AI_ERROR_MAP;

export function aiHttpError(
  code: AiErrorCode,
  options?: { message?: string; params?: Record<string, string> },
) {
  return catalogHttpError(AI_ERROR_MAP, code, options);
}

export function aiException(
  code: AiErrorCode,
  options?: { message?: string },
): Error {
  const body = aiHttpError(code, options);
  if (code === 'AI_001') {
    return new ForbiddenException(body);
  }
  if (code === 'AI_003' || code === 'AI_009') {
    return new NotFoundException(body);
  }
  return new BadRequestException(body);
}