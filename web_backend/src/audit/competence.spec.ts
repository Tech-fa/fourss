import { epochMillisTransformer } from '../util/epoch-millis.transformer';
import { isCompetentLead } from './competence';

const june30_2027 = Date.UTC(2027, 5, 30);
const june1_2027 = Date.UTC(2027, 5, 1);
const july1_2027 = Date.UTC(2027, 6, 1);

describe('isCompetentLead', () => {
  const cert = {
    kind: 'lead_auditor_certificate' as const,
    expiresOn: june30_2027,
  };
  const satisfactory = {
    kind: 'evaluation' as const,
    issuedOn: Date.UTC(2027, 0, 1),
    result: 'satisfactory' as const,
  };

  it('is true before certificate expiry with satisfactory evaluation', () => {
    expect(isCompetentLead([cert, satisfactory], june1_2027)).toBe(true);
  });

  it('is true when expiry and issued dates were read from MySQL as strings', () => {
    const certFromDb = {
      kind: 'lead_auditor_certificate' as const,
      expiresOn: epochMillisTransformer.from!(String(june30_2027)),
      issuedOn: epochMillisTransformer.from!(String(Date.UTC(2026, 0, 1))),
    };
    expect(isCompetentLead([certFromDb, satisfactory], june1_2027)).toBe(true);
    expect(isCompetentLead([certFromDb, satisfactory], july1_2027)).toBe(false);
  });

  it('is false after certificate expiry', () => {
    expect(isCompetentLead([cert, satisfactory], july1_2027)).toBe(false);
  });

  it('is false when latest evaluation is unsatisfactory', () => {
    const laterBad = {
      kind: 'evaluation' as const,
      issuedOn: Date.UTC(2027, 4, 1),
      result: 'unsatisfactory' as const,
    };
    expect(isCompetentLead([cert, satisfactory, laterBad], june1_2027)).toBe(
      false,
    );
  });
});