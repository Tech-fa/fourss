import { InvestigationAction } from './entities/investigation.entity';
import { checkNcCloseRules } from './nc-close-rules';

describe('checkNcCloseRules', () => {
  const base = {
    extentStatus: 'none_found' as const,
    riskReviewCount: 0,
    hasInvestigation: false,
    workerParticipantCount: 0,
    noWorkerParticipationReason: null,
    investigationAction: null,
    codedCauseCount: 0,
  };

  it('refuses close when extent is not_assessed', () => {
    expect(
      checkNcCloseRules({ ...base, extentStatus: 'not_assessed' }),
    ).toBe('NON_CONFORMITY_089');
  });

  it('refuses exists_elsewhere without risk review', () => {
    expect(
      checkNcCloseRules({
        ...base,
        extentStatus: 'exists_elsewhere',
        riskReviewCount: 0,
      }),
    ).toBe('NON_CONFORMITY_090');
  });

  it('allows exists_elsewhere with a risk review', () => {
    expect(
      checkNcCloseRules({
        ...base,
        extentStatus: 'exists_elsewhere',
        riskReviewCount: 1,
      }),
    ).toBeNull();
  });

  it('allows none_found without risk review', () => {
    expect(
      checkNcCloseRules({ ...base, extentStatus: 'none_found' }),
    ).toBeNull();
  });

  it('refuses investigation without worker participation or reason', () => {
    expect(
      checkNcCloseRules({
        ...base,
        hasInvestigation: true,
        workerParticipantCount: 0,
        noWorkerParticipationReason: '',
      }),
    ).toBe('NON_CONFORMITY_091');
  });

  it('allows investigation with worker representative participant', () => {
    expect(
      checkNcCloseRules({
        ...base,
        hasInvestigation: true,
        workerParticipantCount: 1,
      }),
    ).toBeNull();
  });

  it('allows investigation with documented non-participation reason', () => {
    expect(
      checkNcCloseRules({
        ...base,
        hasInvestigation: true,
        noWorkerParticipationReason: 'Shift workers unavailable',
      }),
    ).toBeNull();
  });

  it('refuses openRCA close without coded cause', () => {
    expect(
      checkNcCloseRules({
        ...base,
        hasInvestigation: true,
        workerParticipantCount: 1,
        investigationAction: InvestigationAction.OPEN_RCA,
        codedCauseCount: 0,
      }),
    ).toBe('NON_CONFORMITY_092');
  });

  it('allows openRCA close with coded cause', () => {
    expect(
      checkNcCloseRules({
        ...base,
        hasInvestigation: true,
        workerParticipantCount: 1,
        investigationAction: InvestigationAction.OPEN_RCA,
        codedCauseCount: 1,
      }),
    ).toBeNull();
  });
});