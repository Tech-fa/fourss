import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AiSettingsService } from '../ai/ai-settings.service';
import { EmailService } from '../common/email.service';
import { Integration } from '../integrations/integration.entity';
import { IntegrationRevision } from '../integrations/integration-revision.entity';
import { Playground } from '../playground/playground.entity';
import { HostingLocationService } from './hosting-location.service';
import { ResidencyService } from './residency.service';

function mockHosting(
  region: string | null,
  country: string | null,
  provider: 'digitalocean' | 'aws' | 'unknown' = 'digitalocean',
) {
  return {
    getLocation: jest.fn().mockResolvedValue({
      provider,
      region,
      hostname: 'test-host',
      country,
    }),
  };
}

function mockEmail(policy: ReturnType<EmailService['getResidencyEmailPolicy']>) {
  return {
    getResidencyEmailPolicy: jest.fn().mockReturnValue(policy),
  };
}

function mockAi(acknowledged: boolean, featuresOn = true) {
  return {
    getSnapshot: jest.fn().mockResolvedValue({
      enabled: featuresOn,
      disabledFeatures: [],
      envLocked: false,
      crossBorderAcknowledged: acknowledged,
      crossBorderAcknowledgedBy: acknowledged ? 'admin' : null,
      crossBorderAcknowledgedAt: acknowledged ? 1 : null,
    }),
    featureStatus: jest.fn().mockResolvedValue({
      agent_helper: featuresOn,
      document_text: featuresOn,
      clause_suggestions: featuresOn,
      envLocked: false,
    }),
    isCrossBorderAcknowledged: jest.fn().mockResolvedValue(acknowledged),
    getCrossBorderAcknowledgement: jest.fn().mockResolvedValue(
      acknowledged ? { by: 'admin', at: 1 } : null,
    ),
  };
}

function env(overrides: Record<string, string>) {
  return {
    get: (key: string) => overrides[key],
  } as ConfigService;
}

describe('ResidencyService (AC-1)', () => {
  const integrations = { find: jest.fn().mockResolvedValue([]) };
  const revisions = { findOne: jest.fn() };
  const playgrounds = { find: jest.fn().mockResolvedValue([]) };

  async function build(
    config: Record<string, string>,
    emailPolicy: ReturnType<EmailService['getResidencyEmailPolicy']>,
    aiAck: boolean,
    hosting = mockHosting('tor1', 'CA'),
  ) {
    const module = await Test.createTestingModule({
      providers: [
        ResidencyService,
        { provide: ConfigService, useValue: env(config) },
        { provide: HostingLocationService, useValue: hosting },
        { provide: EmailService, useValue: mockEmail(emailPolicy) },
        { provide: AiSettingsService, useValue: mockAi(aiAck) },
        { provide: getRepositoryToken(Integration), useValue: integrations },
        { provide: getRepositoryToken(IntegrationRevision), useValue: revisions },
        { provide: getRepositoryToken(Playground), useValue: playgrounds },
      ],
    }).compile();
    return module.get(ResidencyService);
  }

  const compliantEmail = {
    transport: 'smtp' as const,
    country: 'CA',
    minimalBodies: false,
    sendsFullBodiesAbroad: false,
  };

  const baseEnv = {
    DATA_RESIDENCY: 'CA',
    DB_HOST: 'mysql',
    FILE_STORAGE_DIR: 'storage',
    REDIS_URI: 'redis://redis:6379',
    RABBIT_HOST: 'amqp://guest:guest@rabbitmq:5672',
    EMAIL_TRANSPORT: 'smtp',
    SMTP_COUNTRY: 'CA',
  };

  it('is compliant when hosting, storage, email and AI acknowledgement are OK', async () => {
    const service = await build(baseEnv, compliantEmail, true);
    const report = await service.buildReport();
    expect(report.status).toBe('compliant');
    expect(report.reasons).toEqual([]);
  });

  it('fails hosting_country when detected region is outside Canada', async () => {
    const service = await build(
      baseEnv,
      compliantEmail,
      true,
      mockHosting('nyc3', 'US'),
    );
    const report = await service.buildReport();
    expect(report.status).toBe('not_compliant');
    expect(report.reasons).toEqual(['hosting_country']);
  });

  it('fails storage_location when DB is off-server without country', async () => {
    const service = await build(
      { ...baseEnv, DB_HOST: 'db.external.example' },
      compliantEmail,
      true,
    );
    const report = await service.buildReport();
    expect(report.reasons).toContain('storage_location');
  });

  it('fails email_full_bodies when Resend sends full bodies abroad', async () => {
    const service = await build(
      { ...baseEnv, EMAIL_TRANSPORT: 'resend' },
      {
        transport: 'resend',
        country: 'US',
        minimalBodies: false,
        sendsFullBodiesAbroad: true,
      },
      true,
    );
    const report = await service.buildReport();
    expect(report.reasons).toEqual(['email_full_bodies']);
  });

  it('fails ai_acknowledgement when AI is on without acknowledgement', async () => {
    const service = await build(baseEnv, compliantEmail, false);
    const report = await service.buildReport();
    expect(report.reasons).toEqual(['ai_acknowledgement']);
  });
});