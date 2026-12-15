import { readFileSync } from 'fs';
import { join } from 'path';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import { LEGAL_TOPIC_SEED_NAMES } from '../legal-topics.seed';
import { PACK_SCHEMA, LegalPackFile } from './pack.schema';

const packPath = join(__dirname, 'ontario.pack.json');

const D4_REQUIREMENT_KEYS = [
  'ohsa.s.8',
  'ohsa.s.9-2',
  'ohsa.s.9-6',
  'ohsa.s.9-12',
  'ohsa.s.9-20-21',
  'ohsa.s.9-22',
  'ohsa.s.9-23-28',
  'ohsa.s.9-32',
  'ohsa.s.9-33',
  'ohsa.s.25-2-a',
  'ohsa.s.25-2-c',
  'ohsa.s.25-2-h',
  'ohsa.s.25-2-i',
  'ohsa.s.25-2-j',
  'ohsa.s.25-2-k',
  'ohsa.s.25-2',
  'ohsa.s.25-3',
  'ohsa.s.27',
  'ohsa.s.32-0-1',
  'ohsa.s.32-0-2',
  'ohsa.s.32-0-3',
  'ohsa.s.32-0-4',
  'ohsa.s.32-0-5',
  'ohsa.s.32-0-6',
  'ohsa.s.32-0-7',
  'ohsa.s.32-0-8',
  'ohsa.s.42-3',
  'ohsa.s.43',
  'ohsa.s.51',
  'ohsa.s.52',
  'ohsa.s.53',
  'ohsa.s.53-1',
  'oreg-420-21.critical-injury',
  'oreg-420-21.notice-content',
  'oreg-420-21.prescribed-incidents',
  'oreg-420-21.retention',
  'oreg-297-13.worker-awareness',
  'oreg-297-13.supervisor-awareness',
  'oreg-297-13.records',
  'oreg-297-13.working-at-heights',
  'reg-851.s.7',
  'reg-851.s.51',
  'oreg-213-91.s.26',
  'oreg-213-91.s.26-2',
  'oreg-213-91.s.27-1',
  'oreg-213-91.s.28-1',
  'oreg-213-91.s.29',
  'reg-833.exposure',
  'reg-860.whmis',
  'oreg-381-15.noise',
  'oreg-632-05.program',
  'oreg-490-09.assessment',
  'oreg-480-24.posting',
  'wsia.form-7',
  'reg-1101.station',
  'reg-1101.inspection',
  'reg-1101.certification',
  'esa-2000.poster',
  'esa-2000.disconnect',
  'esa-2000.monitoring',
];

const D4_INSTRUMENT_KEYS = [
  'ohsa',
  'oreg-420-21',
  'oreg-297-13',
  'reg-851',
  'oreg-213-91',
  'reg-833',
  'reg-860',
  'oreg-381-15',
  'oreg-632-05',
  'oreg-490-09',
  'oreg-480-24',
  'wsia',
  'reg-1101',
  'esa-2000',
];

describe('ontario.pack.json (AC-2)', () => {
  const ajv = new Ajv({ allErrors: true, strict: false });
  addFormats(ajv);
  const validate = ajv.compile(PACK_SCHEMA);
  const pack = JSON.parse(readFileSync(packPath, 'utf8')) as LegalPackFile;

  it('validates against pack.schema', () => {
    expect(validate(pack)).toBe(true);
    expect(validate.errors ?? []).toEqual([]);
  });

  it('has unique pack keys and valid topics', () => {
    const topicNames = new Set(LEGAL_TOPIC_SEED_NAMES.map((n) => n.toLowerCase()));
    const instrumentKeys = new Set<string>();
    const requirementKeys = new Set<string>();
    for (const instrument of pack.instruments) {
      expect(instrument.source_url.startsWith('https://www.ontario.ca/laws/')).toBe(
        true,
      );
      expect(instrumentKeys.has(instrument.pack_key)).toBe(false);
      instrumentKeys.add(instrument.pack_key);
      for (const row of instrument.requirements) {
        expect(requirementKeys.has(row.pack_key)).toBe(false);
        requirementKeys.add(row.pack_key);
        expect(topicNames.has(row.topic.toLowerCase())).toBe(true);
      }
    }
  });

  it('includes every D4 instrument and requirement row', () => {
    const instrumentKeys = new Set(pack.instruments.map((i) => i.pack_key));
    const requirementKeys = new Set(
      pack.instruments.flatMap((i) => i.requirements.map((r) => r.pack_key)),
    );
    for (const key of D4_INSTRUMENT_KEYS) {
      expect(instrumentKeys.has(key)).toBe(true);
    }
    for (const key of D4_REQUIREMENT_KEYS) {
      expect(requirementKeys.has(key)).toBe(true);
    }
  });
});