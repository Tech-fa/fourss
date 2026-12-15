import { audienceSiteFromStorage, audienceSiteId, PSY_AUDIENCE_NO_SITE } from './site-id';

describe('audience site ids', () => {
  it('maps null to sentinel and back', () => {
    expect(audienceSiteId(null)).toBe(PSY_AUDIENCE_NO_SITE);
    expect(audienceSiteId('plant-1')).toBe('plant-1');
    expect(audienceSiteFromStorage(PSY_AUDIENCE_NO_SITE)).toBeNull();
    expect(audienceSiteFromStorage('plant-1')).toBe('plant-1');
  });
});