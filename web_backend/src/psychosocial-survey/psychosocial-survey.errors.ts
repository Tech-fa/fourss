import { HttpException, HttpStatus } from '@nestjs/common';

export const PsySurveyErrors = {
  PSY_001: 'psychosocial_survey.template_not_found',
  PSY_002: 'psychosocial_survey.template_in_use',
  PSY_003: 'psychosocial_survey.survey_not_found',
  PSY_004: 'psychosocial_survey.invalid_status',
  PSY_005: 'psychosocial_survey.invalid_audience',
  PSY_006: 'psychosocial_survey.min_group_size_out_of_range',
  PSY_007: 'psychosocial_survey.not_invited',
  PSY_008: 'psychosocial_survey.already_responded',
  PSY_009: 'psychosocial_survey.survey_not_open',
  PSY_010: 'psychosocial_survey.invalid_answers',
  PSY_011: 'psychosocial_survey.team_choice_required',
  PSY_012: 'psychosocial_survey.results_forbidden',
  PSY_013: 'psychosocial_survey.signal_not_found',
  PSY_014: 'psychosocial_survey.assessment_forbidden',
} as const;

export function psyError(
  code: keyof typeof PsySurveyErrors,
  message?: string,
): HttpException {
  return new HttpException(
  {
      code,
      message: PsySurveyErrors[code],
      detail: message,
    },
    HttpStatus.BAD_REQUEST,
  );
}

export function psyNotFound(
  code: keyof typeof PsySurveyErrors,
): HttpException {
  return new HttpException(
    { code, message: PsySurveyErrors[code] },
    HttpStatus.NOT_FOUND,
  );
}

export function psyForbidden(
  code: keyof typeof PsySurveyErrors,
): HttpException {
  return new HttpException(
    { code, message: PsySurveyErrors[code] },
    HttpStatus.FORBIDDEN,
  );
}