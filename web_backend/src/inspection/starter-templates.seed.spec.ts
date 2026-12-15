import { InspectionTemplateKind } from './entities/inspection-template.entity';
import { InspectionItemAnswerType } from './entities/inspection-template-item.entity';
import {
  EQUIPMENT_TYPES_SEED,
  STARTER_TEMPLATES,
} from './starter-templates.seed';

const EXPECTED_TEMPLATE_KEYS = [
  'general_workplace',
  'jhsc_monthly',
  'ladders',
  'fall_protection',
  'first_aid_kit',
  'eyewash',
  'fire_extinguisher',
  'forklift_pre_use',
  'electrical',
  'office',
  'telework',
];

const MIN_ITEMS: Record<string, number> = {
  general_workplace: 20,
  jhsc_monthly: 10,
  ladders: 8,
  fall_protection: 10,
  first_aid_kit: 8,
  eyewash: 6,
  fire_extinguisher: 6,
  forklift_pre_use: 15,
  electrical: 10,
  office: 12,
  telework: 8,
};

const EXPECTED_EQUIPMENT_KEYS = [
  'ladder',
  'fall_protection_harness',
  'first_aid_kit',
  'eyewash_station',
  'fire_extinguisher',
  'forklift',
  'electrical_panel',
  'aed',
  'lifting_device',
];

describe('starter-templates.seed (AC-6)', () => {
  it('defines exactly 11 starter templates and 9 equipment types', () => {
    expect(STARTER_TEMPLATES).toHaveLength(11);
    expect(EQUIPMENT_TYPES_SEED).toHaveLength(9);
    expect(STARTER_TEMPLATES.map((t) => t.seedKey).sort()).toEqual(
      [...EXPECTED_TEMPLATE_KEYS].sort(),
    );
    expect(EQUIPMENT_TYPES_SEED.map((e) => e.seedKey).sort()).toEqual(
      [...EXPECTED_EQUIPMENT_KEYS].sort(),
    );
  });

  it('meets minimum items, guidance on every item, and D8 section names', () => {
    const general = STARTER_TEMPLATES.find((t) => t.seedKey === 'general_workplace')!;
    expect(general.kind).toBe(InspectionTemplateKind.GENERAL);
    expect(general.sections.map((s) => s.title)).toEqual([
      'Housekeeping and walkways',
      'Lighting and ventilation',
      'Fire and emergency',
      'Electrical',
      'Machinery and tools',
      'Chemicals and WHMIS labels',
      'Postings',
    ]);
    for (const template of STARTER_TEMPLATES) {
      const itemCount = template.sections.reduce(
        (n, s) => n + s.items.length,
        0,
      );
      expect(itemCount).toBeGreaterThanOrEqual(MIN_ITEMS[template.seedKey]);
      for (const section of template.sections) {
        for (const item of section.items) {
          expect(item.guidance?.trim().length).toBeGreaterThan(10);
        }
      }
    }
    const eyewash = STARTER_TEMPLATES.find((t) => t.seedKey === 'eyewash')!;
    const tempItem = eyewash.sections
      .flatMap((s) => s.items)
      .find((i) => i.prompt.includes('temperature'));
    expect(tempItem?.minValue).toBe(16);
    expect(tempItem?.maxValue).toBe(38);
    const jhscSig = STARTER_TEMPLATES.find((t) => t.seedKey === 'jhsc_monthly')!
      .sections.flatMap((s) => s.items)
      .some((i) => i.answerType === InspectionItemAnswerType.SIGNATURE);
    expect(jhscSig).toBe(true);
  });

  it('links starter equipment templates per D9', () => {
    const ladderTpl = STARTER_TEMPLATES.find((t) => t.seedKey === 'ladders')!;
    expect(ladderTpl.equipmentTypeSeedKeys).toEqual(['ladder']);
    expect(
      STARTER_TEMPLATES.every((t) =>
        (t.clauseRefs ?? []).includes('iso-45001:9.1.1'),
      ),
    ).toBe(true);
  });
});