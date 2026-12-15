import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

describe('PsychosocialSurveyController metadata (AC-7)', () => {
  const source = readFileSync(
    resolve(__dirname, 'psychosocial-survey.controller.ts'),
    'utf8',
  );

  it('declares Psychosocial surveys tag and ApiOperation summaries on handlers', () => {
    expect(source).toContain("@ApiTags('Psychosocial surveys')");
    const opCount = (source.match(/@ApiOperation\(\{/g) ?? []).length;
    const handlerCount = (source.match(/@(Get|Post|Put|Delete)\(/g) ?? []).length;
    expect(opCount).toBeGreaterThanOrEqual(handlerCount);
  });
});