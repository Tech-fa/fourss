import * as fs from 'fs';
import * as path from 'path';
import { uploadLimits, playgroundUploadLimits } from './upload-limits';

const CONTROLLER_ROOT = path.resolve(__dirname, '..');

function controllerFiles(): string[] {
  const roots = [
    'playground',
    'non-conformities',
    'document',
    'audit',
    'risk',
  ];
  return roots.flatMap((dir) => {
    const full = path.join(CONTROLLER_ROOT, dir);
    return fs
      .readdirSync(full)
      .filter((name) => name.endsWith('.controller.ts'))
      .map((name) => path.join(full, name));
  });
}

describe('upload limits on interceptors (AC-2)', () => {
  it('every file interceptor references uploadLimits or playgroundUploadLimits', () => {
    const missing: string[] = [];
    for (const file of controllerFiles()) {
      const source = fs.readFileSync(file, 'utf8');
      if (!/FileInterceptor|FilesInterceptor|AnyFilesInterceptor/.test(source)) {
        continue;
      }
      const lines = source.split('\n');
      lines.forEach((line, index) => {
        if (!line.includes('@UseInterceptors')) {
          return;
        }
        if (/FileInterceptor|FilesInterceptor|AnyFilesInterceptor/.test(line)) {
          const window = lines.slice(index, index + 3).join('\n');
          if (
            !window.includes('uploadLimits()') &&
            !window.includes('playgroundUploadLimits()')
          ) {
            missing.push(`${path.relative(CONTROLLER_ROOT, file)}:${index + 1}`);
          }
        }
      });
    }
    expect(missing).toEqual([]);
  });

  it('exports multer limits from shared helpers', () => {
    expect(uploadLimits().fileSize).toBeGreaterThan(0);
    expect(playgroundUploadLimits().fileSize).toBeGreaterThan(0);
  });
});