import 'reflect-metadata';
import { readFileSync } from 'fs';
import { join } from 'path';
import { ResidencyController } from './residency.controller';

describe('ResidencyController (AC-6)', () => {
  it('declares OpenAPI, permission, and response DTO', () => {
    const source = readFileSync(join(__dirname, 'residency.controller.ts'), 'utf8');
    expect(source).toContain("@ApiTags('System')");
    expect(source).toContain('@ApiOperation');
    expect(source).toContain('DataResidencyReportDto');
    expect(source).toContain('dataResidencyPermission');
    const handler = ResidencyController.prototype.getReport;
    const permission = Reflect.getMetadata('hasPermission', handler) as
      | { subject?: string; actions?: string[] }
      | undefined;
    expect(permission?.subject).toBe('data_residency');
    expect(permission?.actions).toContain('read');
  });
});