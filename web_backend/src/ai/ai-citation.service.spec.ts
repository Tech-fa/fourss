import { AiCitationService } from './ai-citation.service';

describe('AiCitationService (AC-6)', () => {
  const service = new AiCitationService();
  const fullText =
    'Page one text.\fPage two intro.\fPage three has Workers report hazards to their supervisor in daily meetings.';

  const pageOffsets = [0, 14, 30];

  it('accepts a passage on the correct PDF page', () => {
    const passage = 'Workers report hazards to their supervisor';
    expect(
      service.verify({ passage, page: 3 }, { fullText, pageOffsets }),
    ).toBe(service.normalizePassage(passage));
  });

  it('refuses wrong page', () => {
    expect(() =>
      service.verify(
        { passage: 'Workers report hazards to their supervisor', page: 2 },
        { fullText, pageOffsets },
      ),
    ).toThrow();
  });

  it('refuses passage not in text', () => {
    expect(() =>
      service.verify(
        { passage: 'This phrase is nowhere in the document body' },
        { fullText, pageOffsets },
      ),
    ).toThrow();
  });

  it('refuses passage shorter than 20 characters', () => {
    expect(() =>
      service.verify({ passage: 'too short' }, { fullText, pageOffsets }),
    ).toThrow();
  });
});