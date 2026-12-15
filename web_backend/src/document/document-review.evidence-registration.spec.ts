import { EvidenceRecordRegistry } from '../evidence/evidence-record.registry';
import { EVIDENCE_RECORD_DOCUMENT_REVIEW } from '../evidence/evidence-record-types';
import { DocumentReviewEvidenceRegistration } from './document-review.evidence-registration';

describe('DocumentReviewEvidenceRegistration', () => {
  it('registers document_review on module init', async () => {
    const registry = new EvidenceRecordRegistry();
    const reviewRepository = {
      findOne: jest.fn(async () => ({
        id: 'rev-1',
        reviewedAt: 1_700_000_000_000,
        deleted: false,
        document: { documentCode: 'POL-1', team: { id: 5 } },
      })),
    };
    const registration = new DocumentReviewEvidenceRegistration(
      registry,
      reviewRepository as never,
    );
    registration.onModuleInit();
    const def = registry.get(EVIDENCE_RECORD_DOCUMENT_REVIEW);
    expect(def?.defaultClauses).toEqual(['iso-45001:7.5.3', 'cor:1']);
    expect(def?.link('rev-1')).toBe('/plan/documents');
    await expect(def?.title('rev-1')).resolves.toBe('POL-1 periodic review');
    await expect(def?.date('rev-1')).resolves.toBe(1_700_000_000_000);
    await expect(def?.teamOf('rev-1')).resolves.toBe(5);
  });
});