/** JSON shape for jurisdiction starter packs (validated by ontario-pack.data.spec). */

export type LegalPackSector = 'all' | 'industrial' | 'construction';

export interface LegalPackRequirementRow {
  pack_key: string;
  section: string;
  summary: string;
  topic: string;
  sector: LegalPackSector;
  review_note?: string;
}

export interface LegalPackInstrument {
  pack_key: string;
  title: string;
  citation: string;
  instrument_type: 'act' | 'regulation';
  jurisdiction: 'ontario' | 'federal';
  source_url: string;
  issuer?: string;
  requirements: LegalPackRequirementRow[];
}

export interface LegalPackFile {
  pack_id: string;
  pack_version: string;
  instruments: LegalPackInstrument[];
}

export const PACK_SCHEMA = {
  type: 'object',
  required: ['pack_id', 'pack_version', 'instruments'],
  additionalProperties: false,
  properties: {
    pack_id: { type: 'string', minLength: 1 },
    pack_version: { type: 'string', pattern: '^\\d{4}\\.\\d{2}$' },
    instruments: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        required: [
          'pack_key',
          'title',
          'citation',
          'instrument_type',
          'jurisdiction',
          'source_url',
          'requirements',
        ],
        additionalProperties: false,
        properties: {
          pack_key: { type: 'string', minLength: 1, maxLength: 100 },
          title: { type: 'string', minLength: 1 },
          citation: { type: 'string', minLength: 1 },
          instrument_type: { enum: ['act', 'regulation'] },
          jurisdiction: { enum: ['ontario', 'federal'] },
          source_url: { type: 'string', pattern: '^https://www\\.ontario\\.ca/laws/' },
          issuer: { type: 'string' },
          requirements: {
            type: 'array',
            minItems: 1,
            items: {
              type: 'object',
              required: ['pack_key', 'section', 'summary', 'topic', 'sector'],
              additionalProperties: false,
              properties: {
                pack_key: { type: 'string', minLength: 1, maxLength: 100 },
                section: { type: 'string', minLength: 1 },
                summary: { type: 'string', minLength: 1 },
                topic: { type: 'string', minLength: 1 },
                sector: { enum: ['all', 'industrial', 'construction'] },
                review_note: { type: 'string' },
              },
            },
          },
        },
      },
    },
  },
} as const;