import { BadRequestException, NotFoundException } from '@nestjs/common';
import {
  BUILTIN_CONFORMITY_LEVELS,
  BUILTIN_MATURITY_LEVELS,
  BUILTIN_SCALE_CONFORMITY_ID,
  BUILTIN_SCALE_MATURITY_ID,
} from './gap-builtin';
import { GapTemplateStatus } from './entities/gap-template.entity';
import { GapTemplateService } from './gap-template.service';

const validLevels = BUILTIN_CONFORMITY_LEVELS.map((l) => ({
  value: l.value,
  label: l.label,
  scorePercent: l.scorePercent,
  isGap: l.isGap,
  isNotApplicable: l.isNotApplicable,
  color: l.color,
  sortOrder: l.sortOrder,
}));

describe('GapTemplateService (AC-2)', () => {
  let service: GapTemplateService;

  beforeEach(() => {
    service = new GapTemplateService(
      { find: jest.fn(), findOne: jest.fn(), save: jest.fn(), create: jest.fn() } as never,
      { find: jest.fn(), delete: jest.fn(), save: jest.fn(), create: jest.fn() } as never,
      { find: jest.fn(), findOne: jest.fn(), save: jest.fn(), create: jest.fn() } as never,
      { find: jest.fn(), save: jest.fn(), create: jest.fn() } as never,
      { findOne: jest.fn() } as never,
      { findOne: jest.fn() } as never,
      { findOne: jest.fn() } as never,
    );
  });

  it('builtin conformity levels match seed (AC-2)', () => {
    const levels = service.builtinConformityLevels();
    expect(levels).toHaveLength(BUILTIN_CONFORMITY_LEVELS.length);
    const conforming = levels.find((l) => l.key === 'conforming')!;
    expect(Number(conforming.scorePercent)).toBe(100);
    expect(conforming.isGap).toBe(false);
    const partial = levels.find((l) => l.key === 'partially_conforming')!;
    expect(Number(partial.scorePercent)).toBe(50);
    expect(partial.isGap).toBe(true);
    const non = levels.find((l) => l.key === 'nonconforming')!;
    expect(Number(non.scorePercent)).toBe(0);
    expect(non.isGap).toBe(true);
    const na = levels.find((l) => l.key === 'not_applicable')!;
    expect(na.scorePercent).toBeNull();
    expect(na.isNotApplicable).toBe(true);
  });

  it('builtin maturity levels match seed (AC-2)', () => {
    const byKey = new Map(BUILTIN_MATURITY_LEVELS.map((l) => [l.key, l]));
    expect(byKey.get('not_addressed')?.scorePercent).toBe(0);
    expect(byKey.get('not_addressed')?.isGap).toBe(true);
    expect(byKey.get('informal')?.scorePercent).toBe(25);
    expect(byKey.get('defined')?.scorePercent).toBe(50);
    expect(byKey.get('implemented')?.scorePercent).toBe(75);
    expect(byKey.get('implemented')?.isGap).toBe(false);
    expect(byKey.get('effective_improving')?.scorePercent).toBe(100);
    expect(byKey.get('not_applicable')?.isNotApplicable).toBe(true);
    expect(BUILTIN_SCALE_CONFORMITY_ID).toBeTruthy();
    expect(BUILTIN_SCALE_MATURITY_ID).toBeTruthy();
  });

  it('refuses built-in scale update and delete (AC-2)', async () => {
  const scaleRepo = {
    findOne: jest.fn(async () => ({
      id: BUILTIN_SCALE_CONFORMITY_ID,
      builtIn: true,
      deleted: false,
    })),
  };
  service = new GapTemplateService(
    scaleRepo as never,
    { find: jest.fn(), delete: jest.fn(), save: jest.fn(), create: jest.fn() } as never,
    { find: jest.fn(), findOne: jest.fn(), save: jest.fn(), create: jest.fn() } as never,
    { find: jest.fn(), save: jest.fn(), create: jest.fn() } as never,
    { findOne: jest.fn() } as never,
    { findOne: jest.fn() } as never,
    { findOne: jest.fn() } as never,
  );
    await expect(
      service.updateScale(BUILTIN_SCALE_CONFORMITY_ID, {
        name: 'X',
        levels: BUILTIN_CONFORMITY_LEVELS.map((l) => ({
          value: l.value,
          label: l.label,
          scorePercent: l.scorePercent,
          isGap: l.isGap,
          isNotApplicable: l.isNotApplicable,
          color: l.color,
          sortOrder: l.sortOrder,
        })),
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.deleteScale(BUILTIN_SCALE_CONFORMITY_ID)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('refuses invalid custom scale levels (AC-2)', () => {
    const base = {
      value: 1,
      label: 'A',
      scorePercent: 50,
      isGap: false,
      isNotApplicable: false,
      color: '#000000',
      sortOrder: 1,
    };
    expect(() =>
      service.validateScaleLevels([base]),
    ).toThrow(BadRequestException);
    expect(() =>
      service.validateScaleLevels([
        { ...base, isNotApplicable: true, scorePercent: null },
        { ...base, sortOrder: 2, isNotApplicable: true, scorePercent: null },
      ]),
    ).toThrow(BadRequestException);
    expect(() =>
      service.validateScaleLevels([
        base,
        { ...base, sortOrder: 2, scorePercent: 150 },
      ]),
    ).toThrow(BadRequestException);
  });

  it('throws not found for missing scale', async () => {
    const scaleRepo = { findOne: jest.fn(async () => null) };
    service = new GapTemplateService(
      scaleRepo as never,
      { find: jest.fn(), delete: jest.fn(), save: jest.fn(), create: jest.fn() } as never,
      { find: jest.fn(), findOne: jest.fn(), save: jest.fn(), create: jest.fn() } as never,
      { find: jest.fn(), save: jest.fn(), create: jest.fn() } as never,
      { findOne: jest.fn() } as never,
      { findOne: jest.fn() } as never,
      { findOne: jest.fn() } as never,
    );
    await expect(service.getScale('missing')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('lists scales and creates a custom scale', async () => {
    const scaleRow = {
      id: 'scale-custom',
      key: null,
      name: 'Custom',
      builtIn: false,
      deleted: false,
    };
    const scaleRepo = {
      find: jest.fn(async () => [scaleRow]),
      findOne: jest.fn(async () => scaleRow),
      save: jest.fn(async (row) => row),
      create: jest.fn((row) => row),
    };
    const levelRepo = {
      find: jest.fn(async () =>
        BUILTIN_CONFORMITY_LEVELS.map((l) => ({
          ...l,
          scaleId: scaleRow.id,
          scorePercent: l.scorePercent === null ? null : String(l.scorePercent),
        })),
      ),
      delete: jest.fn(),
      save: jest.fn(async (row) => row),
      create: jest.fn((row) => row),
    };
    service = new GapTemplateService(
      scaleRepo as never,
      levelRepo as never,
      { find: jest.fn(), findOne: jest.fn(), save: jest.fn(), create: jest.fn() } as never,
      { find: jest.fn(), save: jest.fn(), create: jest.fn() } as never,
      { findOne: jest.fn() } as never,
      { findOne: jest.fn() } as never,
      { findOne: jest.fn() } as never,
    );
    const listed = await service.listScales();
    expect(listed).toHaveLength(1);
    expect(listed[0].levels.length).toBeGreaterThan(1);
    const created = await service.createScale(
      { name: 'New scale', levels: validLevels },
      { id: 'u1' } as never,
    );
    expect(created.name).toBe('Custom');
    expect(scaleRepo.save).toHaveBeenCalled();
  });

  it('manages draft templates and copies built-in', async () => {
    const draftTemplate = {
      id: 'tpl-draft',
      standardVersionId: 'ver-1',
      name: 'Draft',
      description: null,
      scaleId: BUILTIN_SCALE_CONFORMITY_ID,
      twoPart: true,
      implementedWindowMonths: 12,
      status: GapTemplateStatus.DRAFT,
      builtIn: false,
      deleted: false,
    };
    const templateRepo = {
      find: jest.fn(async () => [draftTemplate]),
      findOne: jest.fn(async () => draftTemplate),
      save: jest.fn(async (row) => row),
      create: jest.fn((row) => ({ ...row, id: row.id ?? 'copy-id' })),
    };
    const questionRepo = {
      find: jest.fn(async () => [
        {
          id: 'q1',
          templateId: draftTemplate.id,
          clauseId: 'c1',
          clauseDocumentedInformationId: null,
          text: 'Question?',
          guidance: null,
          sortOrder: 1,
          deleted: false,
        },
      ]),
      save: jest.fn(async (row) => row),
      create: jest.fn((row) => row),
    };
    const scaleRepo = {
      findOne: jest.fn(async () => ({
        id: BUILTIN_SCALE_CONFORMITY_ID,
        builtIn: true,
        deleted: false,
        name: 'Conformity',
        key: 'conformity',
      })),
    };
    const levelRepo = {
      find: jest.fn(async () =>
        BUILTIN_CONFORMITY_LEVELS.map((l) => ({
          ...l,
          scaleId: BUILTIN_SCALE_CONFORMITY_ID,
          scorePercent: l.scorePercent === null ? null : String(l.scorePercent),
        })),
      ),
    };
    const versionRepo = {
      findOne: jest.fn(async () => ({ id: 'ver-1', deleted: false })),
    };
    service = new GapTemplateService(
      scaleRepo as never,
      levelRepo as never,
      templateRepo as never,
      questionRepo as never,
      versionRepo as never,
      { findOne: jest.fn(async () => ({ id: 'c1', standardVersionId: 'ver-1' })) } as never,
      { findOne: jest.fn() } as never,
    );
    expect(await service.listTemplates()).toHaveLength(1);
    const updated = await service.updateTemplate('tpl-draft', { name: 'Renamed' });
    expect(updated.name).toBe('Renamed');
    const createdQ = await service.createQuestion('tpl-draft', {
      clauseId: 'c1',
      text: 'New question',
      sortOrder: 2,
    } as never);
    expect(createdQ.text).toBe('New question');
    const published = await service.setTemplateStatus(
      'tpl-draft',
      GapTemplateStatus.PUBLISHED,
    );
    expect(published.status).toBe(GapTemplateStatus.PUBLISHED);
    const questions = await service.listQuestions('tpl-draft');
    expect(questions).toHaveLength(1);

    const copy = await service.copyTemplate('tpl-draft', { id: 'u1' } as never);
    expect(copy.builtIn).toBe(false);
    expect(questionRepo.save).toHaveBeenCalled();

    await service.deleteTemplate('tpl-draft');
    expect(draftTemplate.deleted).toBe(true);
  });

  it('soft-deletes a custom scale', async () => {
    const scale = {
      id: 'custom-scale',
      builtIn: false,
      deleted: false,
    };
    const scaleRepo = {
      findOne: jest.fn(async () => scale),
      save: jest.fn(async (row) => row),
    };
    service = new GapTemplateService(
      scaleRepo as never,
      { find: jest.fn(), delete: jest.fn(), save: jest.fn(), create: jest.fn() } as never,
      { find: jest.fn(), findOne: jest.fn(), save: jest.fn(), create: jest.fn() } as never,
      { find: jest.fn(), save: jest.fn(), create: jest.fn() } as never,
      { findOne: jest.fn() } as never,
      { findOne: jest.fn() } as never,
      { findOne: jest.fn() } as never,
    );
    await service.deleteScale('custom-scale');
    expect(scale.deleted).toBe(true);
  });
});