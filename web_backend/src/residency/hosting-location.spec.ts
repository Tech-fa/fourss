import { detectHostingLocation, gcpRegionFromZone } from './hosting-location';

function mockFetch(handlers: Record<string, string | ((url: string) => string | null)>) {
  return jest.fn(async (url: string, init?: RequestInit) => {
    const key = init?.method === 'PUT' ? `${init.method} ${url}` : url;
    const handler = handlers[key] ?? handlers[url];
    if (!handler) {
      return new Response('', { status: 404 });
    }
    const body = typeof handler === 'function' ? handler(url) : handler;
    if (body == null) {
      return new Response('', { status: 404 });
    }
    return new Response(body, { status: 200 });
  }) as typeof fetch;
}

describe('detectHostingLocation', () => {
  it('reads DigitalOcean region and maps tor1 to CA', async () => {
    const fetchFn = mockFetch({
      'http://169.254.169.254/metadata/v1/region': 'tor1\n',
      'http://169.254.169.254/metadata/v1/hostname': 'fourss-api',
    });
    const loc = await detectHostingLocation(fetchFn);
    expect(loc).toEqual({
      provider: 'digitalocean',
      region: 'tor1',
      hostname: 'fourss-api',
      country: 'CA',
    });
  });

  it('reads AWS placement region and maps ca-central-1 to CA', async () => {
    const fetchFn = mockFetch({
      'PUT http://169.254.169.254/latest/api/token': 'token',
      'http://169.254.169.254/latest/meta-data/placement/region': 'ca-central-1',
      'http://169.254.169.254/latest/meta-data/hostname': 'ip-10-0-0-1',
    });
    const loc = await detectHostingLocation(fetchFn);
    expect(loc.provider).toBe('aws');
    expect(loc.region).toBe('ca-central-1');
    expect(loc.country).toBe('CA');
  });

  it('returns unknown when no cloud metadata responds', async () => {
    const fetchFn = mockFetch({});
    const loc = await detectHostingLocation(fetchFn);
    expect(loc.provider).toBe('unknown');
    expect(loc.region).toBeNull();
    expect(loc.country).toBeNull();
  });
});

describe('gcpRegionFromZone', () => {
  it('strips zone suffix', () => {
    expect(gcpRegionFromZone('northamerica-northeast2-a')).toBe(
      'northamerica-northeast2',
    );
  });
});