import { ConfigService } from '@nestjs/config';
import { AiSettingsService } from './ai-settings.service';
import { AiFeatureKey } from './ai-features';

describe('AiSettingsService cross-border (AC-4)', () => {
  function service(
    dataResidency: string,
    row: { crossBorderAcknowledgedAt: number | null },
  ) {
    const config = {
      get: (key: string) => (key === 'DATA_RESIDENCY' ? dataResidency : undefined),
    } as ConfigService;
    const repo = {
      findOne: jest.fn().mockResolvedValue({
        id: '1',
        enabled: true,
        disabledFeatures: [],
        deleted: false,
        crossBorderAcknowledgedBy: row.crossBorderAcknowledgedAt ? 'admin' : null,
        crossBorderAcknowledgedAt: row.crossBorderAcknowledgedAt,
      }),
    };
    return new AiSettingsService(repo as never, config);
  }

  it('blocks features when CA residency and no acknowledgement', async () => {
    const s = service('CA', { crossBorderAcknowledgedAt: null });
    await expect(s.isFeatureEnabled(AiFeatureKey.AGENT_HELPER)).resolves.toBe(false);
  });

  it('allows features when acknowledgement is set', async () => {
    const s = service('CA', { crossBorderAcknowledgedAt: Date.now() });
    await expect(s.isFeatureEnabled(AiFeatureKey.AGENT_HELPER)).resolves.toBe(true);
  });

  it('skips acknowledgement when DATA_RESIDENCY=none', async () => {
    const s = service('none', { crossBorderAcknowledgedAt: null });
    await expect(s.isFeatureEnabled(AiFeatureKey.AGENT_HELPER)).resolves.toBe(true);
  });
});