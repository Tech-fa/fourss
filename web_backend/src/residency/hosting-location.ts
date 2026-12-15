import {
  countryFromAwsRegion,
  countryFromGcpRegion,
  countryFromHostingRegion,
} from './region-country';

export type HostingProvider = 'digitalocean' | 'aws' | 'gcp' | 'unknown';

export interface HostingLocation {
  provider: HostingProvider;
  region: string | null;
  hostname: string | null;
  country: string | null;
}

export type FetchLike = typeof fetch;

const METADATA_TIMEOUT_MS = 2000;

const UNKNOWN_LOCATION: HostingLocation = {
  provider: 'unknown',
  region: null,
  hostname: null,
  country: null,
};

async function readText(
  fetchFn: FetchLike,
  url: string,
  init?: RequestInit,
): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), METADATA_TIMEOUT_MS);
  timer.unref?.();
  try {
    const res = await fetchFn(url, { ...init, signal: controller.signal });
    if (!res.ok) return null;
    const text = (await res.text()).trim();
    return text || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function probeDigitalOcean(fetchFn: FetchLike): Promise<HostingLocation | null> {
  const headers = { 'Metadata-Flavor': 'DigitalOcean' };
  const base = 'http://169.254.169.254/metadata/v1';
  const region = await readText(fetchFn, `${base}/region`, { headers });
  if (!region) return null;
  const hostname = await readText(fetchFn, `${base}/hostname`, { headers });
  return {
    provider: 'digitalocean',
    region,
    hostname,
    country: countryFromHostingRegion(region),
  };
}

async function probeAwsEc2(fetchFn: FetchLike): Promise<HostingLocation | null> {
  const token = await readText(fetchFn, 'http://169.254.169.254/latest/api/token', {
    method: 'PUT',
    headers: { 'X-aws-ec2-metadata-token-ttl-seconds': '60' },
  });
  const metaHeaders: Record<string, string> = token
    ? { 'X-aws-ec2-metadata-token': token }
    : {};
  const region = await readText(
    fetchFn,
    'http://169.254.169.254/latest/meta-data/placement/region',
    { headers: metaHeaders },
  );
  if (!region) return null;
  const hostname = await readText(
    fetchFn,
    'http://169.254.169.254/latest/meta-data/hostname',
    { headers: metaHeaders },
  );
  return {
    provider: 'aws',
    region,
    hostname,
    country: countryFromAwsRegion(region),
  };
}

async function probeGcp(fetchFn: FetchLike): Promise<HostingLocation | null> {
  const headers = { 'Metadata-Flavor': 'Google' };
  const zonePath = await readText(
    fetchFn,
    'http://metadata.google.internal/computeMetadata/v1/instance/zone',
    { headers },
  );
  if (!zonePath) return null;
  const zoneName = zonePath.split('/').pop() ?? '';
  const region = gcpRegionFromZone(zoneName);
  const hostname = await readText(
    fetchFn,
    'http://metadata.google.internal/computeMetadata/v1/instance/hostname',
    { headers },
  );
  return {
    provider: 'gcp',
    region,
    hostname,
    country: region ? countryFromGcpRegion(region) : null,
  };
}

/** Zone slug like `northamerica-northeast2-a` → region `northamerica-northeast2`. */
export function gcpRegionFromZone(zone: string): string | null {
  const name = zone.trim();
  if (!name) return null;
  const match = /^(.+)-[a-z]$/.exec(name);
  return match?.[1] ?? name;
}

export async function detectHostingLocation(
  fetchFn: FetchLike = fetch,
): Promise<HostingLocation> {
  for (const probe of [probeDigitalOcean, probeAwsEc2, probeGcp]) {
    const found = await probe(fetchFn);
    if (found) return found;
  }
  return { ...UNKNOWN_LOCATION };
}