import { catalogHttpError } from '../common/errors/catalog-http-error';

export const REMINDER_ERROR_MAP = {
  REMINDER_001: { message: 'Unknown escalation recipient' },
  REMINDER_002: { message: 'Unknown reminder date for this record type' },
  REMINDER_003: { message: 'Overdue days must be at least 1' },
  REMINDER_004: {
    message:
      'Level 2 overdue days must be greater than level 1 for the same record type and date',
  },
  REMINDER_005: { message: 'Reminder escalation not found' },
  REMINDER_006: { message: 'An escalation already exists for this level' },
  REMINDER_007: { message: 'Unknown reminder status for this record type' },
  REMINDER_008: { message: 'Escalation recipient keys cannot be empty' },
  REMINDER_009: { message: 'Invalid reminder delivery preference' },
} as const;

export type ReminderErrorCode = keyof typeof REMINDER_ERROR_MAP;

export function reminderHttpError(
  code: ReminderErrorCode,
  options?: { cause?: unknown; message?: string; params?: Record<string, string> },
) {
  return catalogHttpError(REMINDER_ERROR_MAP, code, options);
}