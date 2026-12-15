import 'reflect-metadata';
import { shouldTrackEntity } from '../history/track-changes.decorator';
import { ClauseEvidenceLink } from './entities/clause-evidence-link.entity';
import { EvidenceMappingRule } from './entities/evidence-mapping-rule.entity';

describe('Evidence entities (AC-8)', () => {
  it('tracks changes on clause evidence links and mapping rules', () => {
    expect(shouldTrackEntity(ClauseEvidenceLink)).toBe(true);
    expect(shouldTrackEntity(EvidenceMappingRule)).toBe(true);
  });
});