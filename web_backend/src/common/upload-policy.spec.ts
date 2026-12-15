import * as fs from 'fs';
import * as path from 'path';
import { BadRequestException } from '@nestjs/common';
import { UploadPolicy } from './upload-policy';
import { buildUploadSamples } from './upload-policy.samples';
import {
  ALLOWED_EXTENSIONS,
  DEFAULT_UPLOAD_MAX_MB,
  DENIED_EXTENSIONS,
  MACRO_EXTENSIONS,
} from './upload-policy.data';
import { throwUploadError } from './upload.errors';

describe('UploadPolicy (AC-1)', () => {
  it('classifies every D5 sample as expected', async () => {
    const samples = await buildUploadSamples();
    expect(samples.length).toBeGreaterThan(10);
    for (const sample of samples) {
      if (sample.expect === 'allow') {
        const result = await UploadPolicy.check({
          originalName: sample.originalName,
          declaredMime: sample.declaredMime,
          bytes: sample.bytes,
        });
        expect(result.extension).toBeTruthy();
        expect(result.contentType).toBeTruthy();
      } else {
        try {
          await UploadPolicy.check({
            originalName: sample.originalName,
            declaredMime: sample.declaredMime,
            bytes: sample.bytes,
          });
          throw new Error(`expected refusal ${sample.expect}`);
        } catch (error) {
          expect(error).toBeInstanceOf(BadRequestException);
          expect((error as BadRequestException).getResponse()).toMatchObject({
            key: sample.expect,
          });
        }
      }
    }
  });
});

describe('upload policy dashboard sync', () => {
  it('matches web_dashboard upload-policy data', () => {
    const dashboardPath = path.resolve(
      __dirname,
      '../../../web_dashboard/src/util/upload-policy.ts',
    );
    const source = fs.readFileSync(dashboardPath, 'utf8');
    const matchAllowed = source.match(
      /ALLOWED_EXTENSIONS\s*=\s*\[([\s\S]*?)\]\s*as const/,
    );
    expect(matchAllowed).toBeTruthy();
    for (const ext of ALLOWED_EXTENSIONS) {
      expect(source).toContain(`'${ext}'`);
    }
    expect(source).toContain(`DEFAULT_UPLOAD_MAX_MB = ${DEFAULT_UPLOAD_MAX_MB}`);
    for (const ext of DENIED_EXTENSIONS) {
      expect(source).toContain(`'${ext}'`);
    }
    for (const ext of MACRO_EXTENSIONS) {
      expect(source).toContain(`'${ext}'`);
    }
  });
});

describe('upload errors', () => {
  it('throws catalog bodies', () => {
    expect(() => throwUploadError('UPLOAD_001')).toThrow();
  });
});