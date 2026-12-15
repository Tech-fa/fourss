import { readFileSync } from 'fs';
import { globSync } from 'glob';
import { join } from 'path';
import { recordTextFromFields } from './record-text';

describe('Evidence record text (AC-10)', () => {
  const registrationDir = join(__dirname, '../evidence/registrations');

  it('recordTextFromFields includes the title in text', () => {
    const result = recordTextFromFields('Hazard report', ['Detail line']);
    expect(result.text).toContain('Hazard report');
    expect(result.title).toBe('Hazard report');
  });

  it('every evidence registration defines textOf', () => {
    const files = globSync('*.evidence-registration.ts', {
      cwd: registrationDir,
      ignore: ['**/*.spec.ts'],
    });
    expect(files.length).toBeGreaterThan(0);
    const missing: string[] = [];
    for (const file of files) {
      const source = readFileSync(join(registrationDir, file), 'utf8');
      if (!/textOf\s*:/.test(source)) {
        missing.push(file);
      }
    }
    expect(missing).toEqual([]);
  });
});