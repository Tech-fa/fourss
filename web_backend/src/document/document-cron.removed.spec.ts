import * as fs from 'fs';
import * as path from 'path';

describe('DocumentCronService removal (AC-3)', () => {
  it('does not ship document-cron.ts or expire/version cron jobs', () => {
    const cronPath = path.join(__dirname, 'document-cron.ts');
    expect(fs.existsSync(cronPath)).toBe(false);
    const moduleSrc = fs.readFileSync(
      path.join(__dirname, 'document.module.ts'),
      'utf8',
    );
    expect(moduleSrc).not.toContain('DocumentCronService');
    expect(moduleSrc).not.toContain('document-cron');
  });
});