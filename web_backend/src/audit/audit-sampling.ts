import { AuditSampleMethod } from './entities/audit-checklist-response.entity';

export const MAX_SAMPLE_RECORD_IDS = 200;
export const MAX_SAMPLE_RECORD_ID_LENGTH = 100;

export type SampleInput = {
  samplePopulation?: string | null;
  samplePopulationSize?: number | null;
  sampleSize?: number | null;
  sampleMethod?: AuditSampleMethod | null;
  sampleRecordIds?: string[] | null;
};

export type SampleValidationError =
  | 'SAMPLE_SIZE_EXCEEDS_POPULATION'
  | 'SAMPLE_ALL_SIZE_MISMATCH'
  | 'SAMPLE_RECORD_IDS_TOO_MANY'
  | 'SAMPLE_RECORD_ID_TOO_LONG';

export function validateSampleFields(
  input: SampleInput,
): SampleValidationError | null {
  const pop = input.samplePopulationSize;
  const size = input.sampleSize;
  const method = input.sampleMethod;
  if (pop != null && size != null && size > pop) {
    return 'SAMPLE_SIZE_EXCEEDS_POPULATION';
  }
  if (
    method === AuditSampleMethod.ALL &&
    pop != null &&
    size != null &&
    size !== pop
  ) {
    return 'SAMPLE_ALL_SIZE_MISMATCH';
  }
  const ids = input.sampleRecordIds;
  if (ids && ids.length > MAX_SAMPLE_RECORD_IDS) {
    return 'SAMPLE_RECORD_IDS_TOO_MANY';
  }
  if (
    ids?.some((id) => id.length > MAX_SAMPLE_RECORD_ID_LENGTH)
  ) {
    return 'SAMPLE_RECORD_ID_TOO_LONG';
  }
  return null;
}

export function hasAnySampleField(input: SampleInput): boolean {
  return (
    (input.samplePopulation != null && input.samplePopulation !== '') ||
    input.samplePopulationSize != null ||
    input.sampleSize != null ||
    input.sampleMethod != null ||
    (input.sampleRecordIds != null && input.sampleRecordIds.length > 0)
  );
}