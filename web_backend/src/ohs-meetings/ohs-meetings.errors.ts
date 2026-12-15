import { catalogHttpError } from '../common/errors/catalog-http-error';

export const OHS_MEETING_ERROR_MAP = {
  OHS_MEETING_001: { message: 'OH&S meeting not found' },
  OHS_MEETING_002: { message: 'Meeting leader must be senior management' },
  OHS_MEETING_003: { message: 'Meeting date cannot be in the future when marking held' },
  OHS_MEETING_004: { message: 'At least one attendee must be marked attended' },
  OHS_MEETING_005: { message: 'Minutes text is required before marking held' },
  OHS_MEETING_006: { message: 'Approved minutes cannot be changed' },
  OHS_MEETING_007: { message: 'Every worker input needs a response or an action before approval' },
  OHS_MEETING_008: { message: 'Only senior management may approve minutes' },
  OHS_MEETING_009: { message: 'Minutes can only be approved after the meeting is held' },
  OHS_MEETING_010: { message: 'Team not found or not accessible' },
  OHS_MEETING_011: { message: 'Site is not valid for this meeting' },
  OHS_MEETING_012: { message: 'Attendee must be a user or an external name, not both' },
  OHS_MEETING_013: { message: 'Bulk invite requires the meeting site when using site mode' },
  OHS_MEETING_014: { message: 'You are not invited to sign in to this meeting' },
  OHS_MEETING_015: { message: 'Meeting must be planned or held to update attendance' },
  OHS_MEETING_016: { message: 'Agenda item not found' },
  OHS_MEETING_017: { message: 'Worker input not found' },
  OHS_MEETING_018: { message: 'Attendee not found' },
} as const;

export type OhsMeetingErrorCode = keyof typeof OHS_MEETING_ERROR_MAP;

export function ohsMeetingHttpError(
  code: OhsMeetingErrorCode,
  options?: {
    cause?: unknown;
    message?: string;
    params?: Record<string, string>;
  },
) {
  return catalogHttpError(OHS_MEETING_ERROR_MAP, code, options);
}

export const DEFAULT_AGENDA_TOPICS = [
  'Welcome and OH&S policy commitment by senior management',
  "Last year's OH&S performance (incidents, inspections, training)",
  'Audit and COR results',
  'Objectives and plans for the coming year',
  'Changes to rules, procedures and legislation',
  'Worker questions, concerns and suggestions',
] as const;